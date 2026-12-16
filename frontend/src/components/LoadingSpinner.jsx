import { Code2 } from 'lucide-react';

const LoadingSpinner = ({ fullScreen = false, label = 'Loading...' }) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="relative">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center animate-pulse">
          <Code2 className="w-6 h-6 text-violet-400" />
        </div>
        <div className="absolute inset-0 rounded-2xl border-2 border-transparent border-t-violet-500 animate-spin" />
      </div>
      {label && <p className="text-sm text-slate-400 font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center">
        {content}
      </div>
    );
  }

  return <div className="py-12 flex items-center justify-center">{content}</div>;
};

export default LoadingSpinner;
