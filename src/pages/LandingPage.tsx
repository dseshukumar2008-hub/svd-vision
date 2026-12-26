import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { HeroSection } from '../components/landing/HeroSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { SvdIntroSection } from '../components/landing/SvdIntroSection';
import { MatrixPreviewSection } from '../components/landing/MatrixPreviewSection';
import { RankReconstructionSection } from '../components/landing/RankReconstructionSection';

interface LandingPageProps {
  onStartExperiment: () => void;
}

export function LandingPage({ onStartExperiment }: LandingPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#060914] text-slate-100">
      <Navbar onStartExperiment={onStartExperiment} />
      <main className="flex-1">
        <HeroSection onStartExperiment={onStartExperiment} />
        <HowItWorksSection />
        <SvdIntroSection />
        <MatrixPreviewSection />
        <RankReconstructionSection />
      </main>
      <Footer />
    </div>
  );
}
