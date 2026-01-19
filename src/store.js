const { randomUUID } = require('crypto');

const users = [];
const events = [];

function createUser({ name, email, passwordHash, role }) {
  const user = {
    id: randomUUID(),
    name,
    email,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  return user;
}

function findUserByEmail(email) {
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

function findUserById(id) {
  return users.find((u) => u.id === id);
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function createEvent({ title, date, time, description, organizerId }) {
  const event = {
    id: randomUUID(),
    title,
    date,
    time,
    description,
    organizerId,
    participants: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  events.push(event);
  return event;
}

function listEvents() {
  return events;
}

function findEventById(id) {
  return events.find((e) => e.id === id);
}

function updateEvent(event, patch) {
  if (patch.title !== undefined) event.title = patch.title;
  if (patch.date !== undefined) event.date = patch.date;
  if (patch.time !== undefined) event.time = patch.time;
  if (patch.description !== undefined) event.description = patch.description;
  event.updatedAt = new Date().toISOString();
  return event;
}

function deleteEvent(eventId) {
  const index = events.findIndex((e) => e.id === eventId);
  if (index === -1) return false;
  events.splice(index, 1);
  return true;
}

module.exports = {
  users,
  events,
  createUser,
  findUserByEmail,
  findUserById,
  sanitizeUser,
  createEvent,
  listEvents,
  findEventById,
  updateEvent,
  deleteEvent,
};

