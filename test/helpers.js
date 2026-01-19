const request = require('supertest');

const store = require('../src/store');

function resetInMemoryStore() {
  store.users.length = 0;
  store.events.length = 0;
}

async function registerUser(app, { name, email, password, role }) {
  return request(app).post('/register').send({ name, email, password, role });
}

async function loginUser(app, { email, password }) {
  return request(app).post('/login').send({ email, password });
}

async function createOrganizerAndLogin(app, { name, email, password }) {
  await registerUser(app, { name, email, password, role: 'organizer' });
  const loginRes = await loginUser(app, { email, password });
  return loginRes.body.token;
}

async function createAttendeeAndLogin(app, { name, email, password }) {
  await registerUser(app, { name, email, password, role: 'attendee' });
  const loginRes = await loginUser(app, { email, password });
  return loginRes.body.token;
}

module.exports = {
  resetInMemoryStore,
  registerUser,
  loginUser,
  createOrganizerAndLogin,
  createAttendeeAndLogin,
};
