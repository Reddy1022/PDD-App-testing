const COLORS = [
  'from-violet-600 to-indigo-600',
  'from-purple-600 to-pink-600',
  'from-indigo-600 to-cyan-600',
  'from-fuchsia-600 to-purple-600',
  'from-blue-600 to-violet-600',
];

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const pickGradient = (name = '') => {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return COLORS[sum % COLORS.length];
};

const Avatar = ({ user, size = 'md', status = null, className = '' }) => {
  const name = user?.name || user?.username || 'Developer';
  const avatarUrl = user?.avatar;

  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  const dotSizeMap = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
  };

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`${sizeMap[size]} rounded-full object-cover border border-navy-600 bg-navy-800`}
        />
      ) : (
        <div
          className={`${sizeMap[size]} rounded-full bg-gradient-to-br ${pickGradient(
            name
          )} flex items-center justify-center font-semibold text-white border border-white/10 shadow-sm`}
        >
          {getInitials(name)}
        </div>
      )}

      {status && (
        <span
          title={status === 'online' ? 'Online' : 'Offline'}
          className={`absolute -bottom-0.5 -right-0.5 ${dotSizeMap[size]} rounded-full border-2 border-navy-900 ${
            status === 'online' ? 'bg-emerald-400' : 'bg-slate-500'
          }`}
        />
      )}
    </div>
  );
};

export default Avatar;
