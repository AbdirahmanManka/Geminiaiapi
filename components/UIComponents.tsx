import React from 'react';

// --- Card (Ant Design Style) ---
export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: React.ReactNode; bordered?: boolean }> = ({ 
  children, className = "", title, bordered = true 
}) => (
  <div className={`bg-white rounded-lg ${bordered ? 'border border-slate-200 shadow-sm' : ''} ant-card-hover transition-all duration-300 ${className}`}>
    {title && (
      <div className="px-6 py-4 border-b border-slate-100">
        <div className="text-lg font-semibold text-slate-800">{title}</div>
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

// --- Button (Ant Design Style) ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'default' | 'dashed' | 'text' | 'link';
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', size = 'md', block, icon, className = "", ...props }) => {
  const baseStyle = "inline-flex items-center justify-center font-medium transition-all duration-200 rounded-[6px] focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const sizes = {
    sm: "px-3 py-1 text-xs",
    md: "px-4 py-[5px] text-sm", // AntD default height is roughly 32px
    lg: "px-6 py-2 text-base"
  };

  const variants = {
    primary: "bg-teal-600 hover:bg-teal-500 text-white border border-teal-600 shadow-sm focus:ring-teal-500",
    default: "bg-white hover:text-teal-600 hover:border-teal-600 text-slate-700 border border-slate-300 shadow-sm focus:ring-slate-200",
    dashed: "bg-white hover:text-teal-600 hover:border-teal-600 text-slate-700 border border-dashed border-slate-300 focus:ring-slate-200",
    text: "text-slate-700 hover:bg-slate-100",
    link: "text-teal-600 hover:text-teal-500 underline-offset-4 hover:underline"
  };

  const widthClass = block ? "w-full" : "";

  return (
    <button className={`${baseStyle} ${sizes[size]} ${variants[variant]} ${widthClass} ${className}`} {...props}>
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  );
};

// --- Badge/Tag ---
export const Tag: React.FC<{ children: React.ReactNode; color?: 'green' | 'blue' | 'gold' | 'red' | 'default' }> = ({ children, color = 'default' }) => {
  const colors = {
    green: "bg-green-50 text-green-700 border-green-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    gold: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    default: "bg-slate-100 text-slate-600 border-slate-200",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${colors[color]} mr-2 mb-1`}>
      {children}
    </span>
  );
};

// --- Statistic ---
export const Statistic: React.FC<{ title: string; value: string | number; prefix?: React.ReactNode; suffix?: React.ReactNode; valueStyle?: React.CSSProperties }> = ({ 
  title, value, prefix, suffix, valueStyle 
}) => (
  <div className="p-4">
    <div className="text-slate-500 text-sm mb-1">{title}</div>
    <div className="text-2xl font-semibold text-slate-800 flex items-center gap-2" style={valueStyle}>
      {prefix}
      {value}
      {suffix && <span className="text-sm text-slate-500 ml-1">{suffix}</span>}
    </div>
  </div>
);

// --- Table (Simple Wrapper) ---
export const Table: React.FC<{ headers: string[]; data: any[]; renderRow: (item: any, index: number) => React.ReactNode }> = ({ headers, data, renderRow }) => (
  <div className="w-full overflow-x-auto border border-slate-200 rounded-lg">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50 border-b border-slate-200">
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="px-4 py-3 font-medium text-slate-600">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {data.length === 0 ? (
          <tr>
            <td colSpan={headers.length} className="px-4 py-8 text-center text-slate-400">No data available</td>
          </tr>
        ) : (
          data.map((item, i) => renderRow(item, i))
        )}
      </tbody>
    </table>
  </div>
);

// --- Timer ---
export const Timer: React.FC<{ start: number }> = ({ start }) => {
  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [start]);
  
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return <span className="font-mono">{mins.toString().padStart(2, '0')}:{secs.toString().padStart(2, '0')}</span>;
};
