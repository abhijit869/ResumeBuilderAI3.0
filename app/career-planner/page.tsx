import { ResumeBuilderApp } from '@/components/ResumeBuilderApp';

export const metadata = {
  title: 'Career Path Finder | ResumeBuilderAI',
  description: 'Explore early-career roles and resume skills based on your projects and education.',
};

export default function CareerPlannerPage() {
  return <ResumeBuilderApp initialMode="dashboard" initialDashboardTab="career-planner" />;
}
