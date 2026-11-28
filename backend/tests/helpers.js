import request from 'supertest'
import app from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

// Readings are removed through the cascade on the user relation.
export async function resetDatabase() {
  await prisma.user.deleteMany()
}

export async function loginAs(email) {
  const password = 'password123'
  const agent = request.agent(app)

  await agent.post('/api/auth/register').send({ name: 'Test User', email, password }).expect(201)
  await agent.post('/api/auth/login').send({ email, password }).expect(200)
  return agent
}