import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from '../../../public/escudo.svg'

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

const DashboardHeader = ({ onMenuClick }: DashboardHeaderProps) => {
  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-card border-b border-border z-50 px-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onMenuClick} className="sidebar-button">
          <Menu className="w-5 h-5" />
        </Button>
        <div className="font-bold text-lg">
          <img src={logo} alt="Logo" width={80} height={80} />
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
