import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Admin user
  const adminHash = await bcrypt.hash('admin1234', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ecell.iimtrichy.ac.in' },
    update: {},
    create: {
      email: 'admin@ecell.iimtrichy.ac.in',
      passwordHash: adminHash,
      isAdmin: true,
      roles: { create: { role: 'ADMIN', isPrimary: true } },
      profile: {
        create: {
          displayName: 'E-Cell Admin',
          title: 'Administrator',
          organisation: 'IIM Tiruchirappalli',
        },
      },
    },
  })
  console.log('Admin created:', admin.email)

  // Sample investor
  const investorHash = await bcrypt.hash('password123', 12)
  const investor = await prisma.user.upsert({
    where: { email: 'investor@example.com' },
    update: {},
    create: {
      email: 'investor@example.com',
      passwordHash: investorHash,
      roles: { create: { role: 'INVESTOR', isPrimary: true } },
      profile: {
        create: {
          displayName: 'Rajan Mehta',
          title: 'Partner',
          organisation: 'Blume Ventures',
          bio: 'Early-stage investor focused on SaaS and deeptech startups in India.',
          location: 'Mumbai',
        },
      },
    },
  })

  // Sample founder
  const founderHash = await bcrypt.hash('password123', 12)
  const founder = await prisma.user.upsert({
    where: { email: 'founder@example.com' },
    update: {},
    create: {
      email: 'founder@example.com',
      passwordHash: founderHash,
      roles: { create: { role: 'FOUNDER', isPrimary: true } },
      profile: {
        create: {
          displayName: 'Priya Sharma',
          title: 'Co-founder & CEO',
          organisation: 'GreenRoute',
          bio: 'Building sustainable logistics for India. IIM Trichy MBA 2021.',
          location: 'Bengaluru',
        },
      },
    },
  })

  // Sample student
  const studentHash = await bcrypt.hash('password123', 12)
  const student = await prisma.user.upsert({
    where: { email: 'student@iimtrichy.ac.in' },
    update: {},
    create: {
      email: 'student@iimtrichy.ac.in',
      passwordHash: studentHash,
      roles: { create: { role: 'STUDENT', isPrimary: true } },
      profile: {
        create: {
          displayName: 'Arjun Krishnan',
          title: 'MBA Candidate 2026',
          organisation: 'IIM Tiruchirappalli',
          bio: 'Interested in venture building, product management and sustainability.',
          location: 'Trichy',
        },
      },
    },
  })

  // Sample opportunities
  const opp1 = await prisma.opportunity.upsert({
    where: { id: 'seed-opp-1' },
    update: {},
    create: {
      id: 'seed-opp-1',
      createdById: founder.id,
      title: 'Product & Strategy Intern — GreenRoute',
      description: 'GreenRoute is looking for a sharp MBA student to work directly with the founding team on product strategy, market expansion and investor materials.\n\nYou will:\n- Research new market segments\n- Help build financial models\n- Prepare pitch materials\n- Attend investor meetings\n\nThis is a paid, full-time internship over 2 months. Remote-first with occasional travel to Bengaluru.',
      type: 'INTERNSHIP',
      targetRoles: ['STUDENT'],
      status: 'ACTIVE',
      organisation: 'GreenRoute',
      location: 'Remote / Bengaluru',
      compensation: '₹30,000/month',
      deadline: new Date('2027-02-28'),
    },
  })

  const opp2 = await prisma.opportunity.upsert({
    where: { id: 'seed-opp-2' },
    update: {},
    create: {
      id: 'seed-opp-2',
      createdById: investor.id,
      title: 'Investment Opportunity — Seed Round Open',
      description: 'Blume Ventures is actively reviewing seed-stage startups in the following verticals: climate tech, B2B SaaS, healthtech, and edtech.\n\nFounders applying should have:\n- A working prototype or early traction\n- A clear use case and market size\n- A coachable, committed team\n\nWe invest ₹50L–₹2Cr at seed stage.',
      type: 'INVESTMENT',
      targetRoles: ['FOUNDER'],
      status: 'ACTIVE',
      organisation: 'Blume Ventures',
      location: 'India',
    },
  })

  const opp3 = await prisma.opportunity.upsert({
    where: { id: 'seed-opp-3' },
    update: {},
    create: {
      id: 'seed-opp-3',
      createdById: admin.id,
      title: 'Guest Speaker — E-Cell Leadership Series',
      description: 'E-Cell IIM Trichy is inviting founders, investors and operators to share their journeys with our students through a 60-minute in-person or virtual session.\n\nTopics of interest:\n- Starting up from scratch\n- Raising capital\n- Product-market fit\n- Navigating failure and pivots\n\nAll sessions are recorded and shared with our 2,000+ student network.',
      type: 'TALK',
      targetRoles: ['FOUNDER', 'INVESTOR', 'ALUMNI'],
      status: 'ACTIVE',
      organisation: 'E-Cell IIM Trichy',
      location: 'Trichy / Virtual',
    },
  })

  console.log('Opportunities created:', opp1.title, opp2.title, opp3.title)
  console.log('\n✓ Seed complete.')
  console.log('\nTest accounts:')
  console.log('  Admin:    admin@ecell.iimtrichy.ac.in / admin1234')
  console.log('  Investor: investor@example.com / password123')
  console.log('  Founder:  founder@example.com / password123')
  console.log('  Student:  student@iimtrichy.ac.in / password123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
