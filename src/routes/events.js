const express = require('express');

const {
  createEvent,
  deleteEvent,
  findEventById,
  findUserById,
  listEvents,
  updateEvent,
} = require('../store');
const { requireAuth, requireRole } = require('../middleware/auth');
const { sendEventRegistrationEmail } = require('../services/email');

const router = express.Router();

function requireEvent(req, res, next) {
  const event = findEventById(req.params.id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  req.event = event;
  return next();
}

function requireOrganizerOwnership(req, res, next) {
  if (req.event.organizerId !== req.user.id) {
    return res.status(403).json({ error: 'You can only manage your own events' });
  }
  return next();
}

router.get('/events', requireAuth, (req, res) => {
  res.json({ events: listEvents() });
});

router.get('/events/:id', requireAuth, requireEvent, (req, res) => {
  res.json({ event: req.event });
});

router.post('/events', requireAuth, requireRole('organizer'), (req, res) => {
  const { title, date, time, description } = req.body || {};

  if (!date || typeof date !== 'string') {
    return res.status(400).json({ error: 'date is required' });
  }
  if (!time || typeof time !== 'string') {
    return res.status(400).json({ error: 'time is required' });
  }
  if (!description || typeof description !== 'string') {
    return res.status(400).json({ error: 'description is required' });
  }

  const event = createEvent({
    title: typeof title === 'string' ? title : 'Untitled Event',
    date,
    time,
    description,
    organizerId: req.user.id,
  });

  return res.status(201).json({ event });
});

router.put(
  '/events/:id',
  requireAuth,
  requireRole('organizer'),
  requireEvent,
  requireOrganizerOwnership,
  (req, res) => {
    const { title, date, time, description } = req.body || {};

    const event = updateEvent(req.event, {
      title,
      date,
      time,
      description,
    });

    return res.json({ event });
  }
);

router.delete(
  '/events/:id',
  requireAuth,
  requireRole('organizer'),
  requireEvent,
  requireOrganizerOwnership,
  (req, res) => {
    deleteEvent(req.event.id);
    return res.status(204).send();
  }
);

router.post(
  '/events/:id/register',
  requireAuth,
  requireRole('attendee'),
  requireEvent,
  async (req, res) => {
    if (req.event.participants.includes(req.user.id)) {
      return res.status(409).json({ error: 'Already registered for this event' });
    }

    req.event.participants.push(req.user.id);
    req.event.updatedAt = new Date().toISOString();

    // Async email notification
    await sendEventRegistrationEmail({
      userEmail: req.user.email,
      userName: req.user.name,
      eventTitle: req.event.title,
      eventDate: req.event.date,
      eventTime: req.event.time,
    });

    return res.status(201).json({ event: req.event });
  }
);

router.delete(
  '/events/:id/register',
  requireAuth,
  requireRole('attendee'),
  requireEvent,
  (req, res) => {
    const idx = req.event.participants.indexOf(req.user.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Not registered for this event' });
    }

    req.event.participants.splice(idx, 1);
    req.event.updatedAt = new Date().toISOString();
    return res.status(204).send();
  }
);

router.get('/me/registrations', requireAuth, requireRole('attendee'), (req, res) => {
  const myEvents = listEvents().filter((e) => e.participants.includes(req.user.id));
  res.json({ events: myEvents });
});

router.get('/events/:id/participants', requireAuth, requireRole('organizer'), requireEvent, requireOrganizerOwnership, (req, res) => {
  const participants = req.event.participants
    .map((userId) => findUserById(userId))
    .filter(Boolean)
    .map((u) => ({ id: u.id, name: u.name, email: u.email }));

  res.json({ participants });
});

module.exports = router;
