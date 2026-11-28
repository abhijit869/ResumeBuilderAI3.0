import { ResumeBuilderApp } from '@/components/ResumeBuilderApp';

export const metadata = {
  title: '18 ATS Resume Templates | ResumeBuilderAi 3.0',
  description: 'Explore 18 resume templates across 7 industry categories.',
};

export default function TemplatesPage() {
  return <ResumeBuilderApp initialMode="landing" initialDashboardTab="templates" />;
}
