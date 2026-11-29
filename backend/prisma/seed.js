import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { prisma } from '../src/lib/prisma.js'
import { formatDateOnly, getReportRanges, todayLocal, toDateOnly } from '../src/utils/dates.js'
import { SLOTS } from '../src/utils/slots.js'

const DEMO_USER = { name: 'Demo User', email: 'demo@example.com', password: 'Demo@1234' }
const BCRYPT_COST = 10
const DAY_MS = 24 * 60 * 60 * 1000

// Values per day in slot order. null leaves a slot empty so days have three or four readings.
const DAILY_VALUES = [
  [96, 138, 122, 131],
  [104, 152, 118, null],
  [92, 129, null, 126],
  [110, 165, 140, 148],
  [99, null, 124, 133],
  [101, 144, 131, 119],
  [118, 171, 149, 152],
]

// A date always maps to the same row, so running the seed later never changes existing data.
const valuesFor = (day) =>
  DAILY_VALUES[Math.floor(toDateOnly(day).getTime() / DAY_MS) % DAILY_VALUES.length]

function* eachDay(from, to) {
  const cursor = toDateOnly(from)
  const end = toDateOnly(to)

  for (; cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    yield formatDateOnly(cursor)
  }
}

// The previous month and the current month so far form one continuous range ending today.
function buildReadings(userId, today) {
  const { previousMonth } = getReportRanges(today)
  const readings = []

  for (const day of eachDay(previousMonth.from, today)) {
    // Today is still in progress, so only its first two slots are filled.
    const slotCount = day === today ? 2 : SLOTS.length

    valuesFor(day)
      .slice(0, slotCount)
      .forEach((value, index) => {
        if (value !== null) {
          readings.push({ userId, date: toDateOnly(day), slot: SLOTS[index], value })
        }
      })
  }

  return readings
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database with a known demo password.')
  }

  const passwordHash = await bcrypt.hash(DEMO_USER.password, BCRYPT_COST)
  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { name: DEMO_USER.name, passwordHash },
    create: { name: DEMO_USER.name, email: DEMO_USER.email, passwordHash },
  })

  // skipDuplicates relies on the (userId, date, slot) unique index, so re-running never creates duplicates.
  const { count } = await prisma.reading.createMany({
    data: buildReadings(user.id, todayLocal()),
    skipDuplicates: true,
  })

  console.log(`Demo user ready: ${DEMO_USER.email} (${count} new readings added)`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())