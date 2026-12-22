import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding PPDK Learning Platform database...');

  const teacherPasswordHash = await bcrypt.hash('Teacher123!', 10);
  const defaultPinHash = await bcrypt.hash('1-2-3', 10);

  // 1. Demo Teacher
  const teacherUser = await prisma.userAccount.upsert({
    where: { id: 'teacher-1' },
    update: {},
    create: {
      id: 'teacher-1',
      fullName: 'Cikgu Aisyah',
      role: UserRole.TEACHER,
      teacherProfile: {
        create: {
          staffId: 'PPDK-T001',
          email: 'aisyah@ppdk.edu.my',
          passwordHash: teacherPasswordHash,
          assignedClassroom: 'Bilik Anggerik',
        },
      },
    },
  });

  // 2. Five Demo Children
  const childrenData = [
    {
      id: 'child-1',
      fullName: 'Adam',
      avatarIconUrl: 'avatars/cat.svg',
      soundOn: true,
      reducedMotion: false,
    },
    {
      id: 'child-2',
      fullName: 'Siti',
      avatarIconUrl: 'avatars/rabbit.svg',
      soundOn: true,
      reducedMotion: false,
    },
    {
      id: 'child-3',
      fullName: 'Wei Ming',
      avatarIconUrl: 'avatars/panda.svg',
      soundOn: true,
      reducedMotion: true,
    },
    {
      id: 'child-4',
      fullName: 'Priya',
      avatarIconUrl: 'avatars/owl.svg',
      soundOn: false,
      reducedMotion: false,
    },
    {
      id: 'child-5',
      fullName: 'Haziq',
      avatarIconUrl: 'avatars/lion.svg',
      soundOn: true,
      reducedMotion: false,
    },
  ];

  for (const child of childrenData) {
    await prisma.userAccount.upsert({
      where: { id: child.id },
      update: {},
      create: {
        id: child.id,
        fullName: child.fullName,
        role: UserRole.CHILD,
        childProfile: {
          create: {
            avatarIconUrl: child.avatarIconUrl,
            pinHash: defaultPinHash,
            failedPinCount: 0,
            sensoryPref: { soundOn: child.soundOn, reducedMotion: child.reducedMotion },
            teacherId: teacherUser.id,
          },
        },
      },
    });
  }

  // 3. Six Learning Activities (2 Literacy, 2 Numeracy, 2 Social)
  const activities = [
    {
      id: 'act-lit-1',
      type: 'LITERACY',
      title: 'Match the Animal: Cat',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-cat.mp3',
      visualAssetUrl: 'flashcards-svg/cat.svg',
      content: {
        promptWord: 'CAT',
        spokenInstruction: 'Tap the picture of the cat!',
        options: [
          { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
          { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
          { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
        ],
        correctOptionId: 'opt-cat',
        questions: [
          {
            promptWord: 'CAT',
            spokenInstruction: 'Tap the picture of the cat!',
            options: [
              { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
              { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
              { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
            ],
            correctOptionId: 'opt-cat',
          },
          {
            promptWord: 'BIRD',
            spokenInstruction: 'Tap the picture of the bird!',
            options: [
              { id: 'opt-dog', label: 'Dog', imageUrl: 'flashcards-svg/dog.svg' },
              { id: 'opt-bird', label: 'Bird', imageUrl: 'flashcards-svg/bird.svg' },
              { id: 'opt-cat', label: 'Cat', imageUrl: 'flashcards-svg/cat.svg' },
            ],
            correctOptionId: 'opt-bird',
          },
        ],
      },
    },
    {
      id: 'act-lit-2',
      type: 'LITERACY',
      title: 'Match the Fruit: Apple',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/tap-apple.mp3',
      visualAssetUrl: 'flashcards-svg/apple.svg',
      content: {
        promptWord: 'APPLE',
        spokenInstruction: 'Tap the picture of the apple!',
        options: [
          { id: 'opt-banana', label: 'Banana', imageUrl: 'flashcards-svg/banana.svg' },
          { id: 'opt-apple', label: 'Apple', imageUrl: 'flashcards-svg/apple.svg' },
          { id: 'opt-orange', label: 'Orange', imageUrl: 'flashcards-svg/orange.svg' },
        ],
        correctOptionId: 'opt-apple',
      },
    },
    {
      id: 'act-num-1',
      type: 'NUMERACY',
      title: 'Count the Stars (3)',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/count-stars-3.mp3',
      visualAssetUrl: 'flashcards-svg/stars-3.svg',
      content: {
        spokenInstruction: 'How many stars do you see?',
        objectIcon: 'star',
        count: 3,
        choices: [2, 3, 4],
      },
    },
    {
      id: 'act-num-2',
      type: 'NUMERACY',
      title: 'Count the Apples (5)',
      difficultyLevel: 2,
      audioPromptUrl: 'audio-prompts/count-apples-5.mp3',
      visualAssetUrl: 'flashcards-svg/apples-5.svg',
      content: {
        spokenInstruction: 'Count the apples and tap the number!',
        objectIcon: 'apple',
        count: 5,
        choices: [4, 5, 6],
      },
    },
    {
      id: 'act-soc-1',
      type: 'SOCIAL',
      title: 'Pick the Happy Face',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/pick-happy.mp3',
      visualAssetUrl: 'flashcards-svg/emotion-happy.svg',
      content: {
        spokenInstruction: 'Tap the happy face!',
        targetEmotion: 'HAPPY',
        options: [
          { id: 'happy', label: 'Happy', imageUrl: 'flashcards-svg/emotion-happy.svg' },
          { id: 'sad', label: 'Sad', imageUrl: 'flashcards-svg/emotion-sad.svg' },
        ],
        correctOptionId: 'happy',
      },
    },
    {
      id: 'act-soc-2',
      type: 'SOCIAL',
      title: 'Morning Routine: Brush Teeth',
      difficultyLevel: 1,
      audioPromptUrl: 'audio-prompts/brush-teeth.mp3',
      visualAssetUrl: 'flashcards-svg/brush-teeth.svg',
      content: {
        spokenInstruction: 'What do we do after waking up?',
        options: [
          { id: 'brush', label: 'Brush Teeth', imageUrl: 'flashcards-svg/brush-teeth.svg' },
          { id: 'sleep', label: 'Go to Sleep', imageUrl: 'flashcards-svg/sleep.svg' },
        ],
        correctOptionId: 'brush',
      },
    },
  ];

  for (const act of activities) {
    await prisma.learningActivity.upsert({
      where: { id: act.id },
      update: act,
      create: act,
    });
  }

  // 4. Assign activities to all 5 children
  for (const child of childrenData) {
    for (const act of activities) {
      await prisma.assignment.upsert({
        where: {
          childId_activityId: {
            childId: child.id,
            activityId: act.id,
          },
        },
        update: {},
        create: {
          childId: child.id,
          activityId: act.id,
          difficultyLevel: act.difficultyLevel,
        },
      });
    }
  }

  // 5. Badge Milestones
  const badges = [
    {
      badgeId: 'badge-first-star',
      badgeTitle: 'First Star Explorer',
      badgeGraphicUrl: 'reward-badges/first-star.svg',
      starThreshold: 1,
    },
    {
      badgeId: 'badge-bright-learner',
      badgeTitle: 'Bright Learner',
      badgeGraphicUrl: 'reward-badges/bright-learner.svg',
      starThreshold: 5,
    },
    {
      badgeId: 'badge-super-achiever',
      badgeTitle: 'PPDK Super Achiever',
      badgeGraphicUrl: 'reward-badges/super-achiever.svg',
      starThreshold: 10,
    },
  ];

  for (const badge of badges) {
    await prisma.rewardBadge.upsert({
      where: { badgeId: badge.badgeId },
      update: badge,
      create: badge,
    });
  }

  console.log('Seed completed: 1 teacher, 5 children, 6 activities, 3 badge milestones.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
