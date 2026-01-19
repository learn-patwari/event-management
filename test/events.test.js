process.env.JWT_SECRET = 'test_secret';

jest.mock('../src/services/email', () => ({
  sendEventRegistrationEmail: jest.fn().mockResolvedValue({ messageId: 'test' }),
}));

const request = require('supertest');

const app = require('../src/app');
const {
  createAttendeeAndLogin,
  createOrganizerAndLogin,
  registerUser,
  resetInMemoryStore,
} = require('./helpers');

beforeEach(() => {
  resetInMemoryStore();
});

describe('Events', () => {
  test('GET /events requires auth', async () => {
    const res = await request(app).get('/events');
    expect(res.status).toBe(401);
  });

  test('Organizer can create, update, delete own event', async () => {
    const token = await createOrganizerAndLogin(app, {
      name: 'Org1',
      email: 'org1@example.com',
      password: 'secret123',
    });

    const createRes = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'React Workshop',
        date: '2026-01-20',
        time: '18:00',
        description: 'Intro to hooks',
      });

    expect(createRes.status).toBe(201);
    const eventId = createRes.body.event.id;
    expect(eventId).toBeTruthy();

    const updateRes = await request(app)
      .put(`/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Updated desc' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.description).toBe('Updated desc');

    const deleteRes = await request(app)
      .delete(`/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleteRes.status).toBe(204);
  });

  test('Attendee cannot create events (403)', async () => {
    const token = await createAttendeeAndLogin(app, {
      name: 'Att',
      email: 'att@example.com',
      password: 'secret123',
    });

    const res = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Nope',
        date: '2026-01-20',
        time: '18:00',
        description: 'Should fail',
      });

    expect(res.status).toBe(403);
  });

  test('Organizer cannot update events they do not own (403)', async () => {
    const org1Token = await createOrganizerAndLogin(app, {
      name: 'Org1',
      email: 'org1@example.com',
      password: 'secret123',
    });

    const createRes = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${org1Token}`)
      .send({
        title: 'Event',
        date: '2026-01-20',
        time: '18:00',
        description: 'Owned by org1',
      });

    const eventId = createRes.body.event.id;

    const org2Token = await createOrganizerAndLogin(app, {
      name: 'Org2',
      email: 'org2@example.com',
      password: 'secret123',
    });

    const updateRes = await request(app)
      .put(`/events/${eventId}`)
      .set('Authorization', `Bearer ${org2Token}`)
      .send({ description: 'Hacked' });

    expect(updateRes.status).toBe(403);
  });

  test('Attendee can register for event; duplicate registration is rejected', async () => {
    const organizerToken = await createOrganizerAndLogin(app, {
      name: 'Org',
      email: 'org@example.com',
      password: 'secret123',
    });

    const createRes = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Node Meetup',
        date: '2026-02-01',
        time: '19:00',
        description: 'Async/Await',
      });

    const eventId = createRes.body.event.id;

    const attendeeToken = await createAttendeeAndLogin(app, {
      name: 'Att',
      email: 'att@example.com',
      password: 'secret123',
    });

    const registerRes = await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.event.participants.length).toBe(1);

    const registerAgainRes = await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);

    expect(registerAgainRes.status).toBe(409);
  });

  test('Organizer can view participants for their event', async () => {
    const organizerToken = await createOrganizerAndLogin(app, {
      name: 'Org',
      email: 'org@example.com',
      password: 'secret123',
    });

    const createRes = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'Node Meetup',
        date: '2026-02-01',
        time: '19:00',
        description: 'Async/Await',
      });

    const eventId = createRes.body.event.id;

    await registerUser(app, {
      name: 'Att',
      email: 'att@example.com',
      password: 'secret123',
      role: 'attendee',
    });

    const attendeeLoginRes = await request(app).post('/login').send({
      email: 'att@example.com',
      password: 'secret123',
    });

    const attendeeToken = attendeeLoginRes.body.token;

    await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);

    const participantsRes = await request(app)
      .get(`/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${organizerToken}`);

    expect(participantsRes.status).toBe(200);
    expect(participantsRes.body.participants.length).toBe(1);
    expect(participantsRes.body.participants[0]).toMatchObject({
      email: 'att@example.com',
      name: 'Att',
    });
  });

  test('Attendee can list their registrations', async () => {
    const organizerToken = await createOrganizerAndLogin(app, {
      name: 'Org',
      email: 'org@example.com',
      password: 'secret123',
    });

    const createRes = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: 'JS Conf',
        date: '2026-02-10',
        time: '10:00',
        description: 'Talks',
      });

    const eventId = createRes.body.event.id;

    const attendeeToken = await createAttendeeAndLogin(app, {
      name: 'Att',
      email: 'att@example.com',
      password: 'secret123',
    });

    await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);

    const myRes = await request(app)
      .get('/me/registrations')
      .set('Authorization', `Bearer ${attendeeToken}`);

    expect(myRes.status).toBe(200);
    expect(myRes.body.events.length).toBe(1);
    expect(myRes.body.events[0].id).toBe(eventId);
  });
});
