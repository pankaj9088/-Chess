import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass, ArrowRight } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-6 relative overflow-hidden">
      
      {/* Background radial glow */}
      <div className="absolute w-80 h-80 bg-red-500/5 rounded-full blur-3xl -z-10 top-1/3 left-1/3" />
      <div className="absolute w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl -z-10 bottom-1/3 right-1/3" />

      {/* ILLUSTRATION */}
      <div className="relative">
        <div className="p-4 rounded-full bg-red-500/10 border border-red-500/20 text-red-400">
          <ShieldAlert className="h-12 w-12" />
        </div>
        {/* Mock visual pieces knocked over */}
        <span className="absolute -top-1 -right-3 text-2xl rotate-45 text-slate-700 select-none">♚</span>
      </div>

      <div className="space-y-2 max-w-sm">
        <h2 className="text-2xl font-bold tracking-tight">Illegal Move (404)</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          The king has stepped onto an attacked square. This position does not exist in our playbook. Let's return you safely back to safety.
        </p>
      </div>

      <Link
        to="/dashboard"
        className="flex items-center gap-1.5 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg hover:shadow-emerald-500/10 hover:scale-105"
      >
        Go to Dashboard <ArrowRight className="h-4.5 w-4.5" />
      </Link>
    </div>
  );
};

export default NotFound;
