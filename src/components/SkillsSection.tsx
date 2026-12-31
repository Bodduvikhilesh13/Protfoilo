import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { SkillCategory } from '../types';

const HUB_CONFIG: Record<
  SkillCategory,
  { cx: number; cy: number; angleOffset: number; radius: number; label: string }
> = {
  Languages: { cx: 230, cy: 190, angleOffset: -155, radius: 112, label: 'Languages' },
  Frameworks: { cx: 670, cy: 190, angleOffset: -60, radius: 108, label: 'Frameworks' },
  Tools: { cx: 230, cy: 430, angleOffset: 65, radius: 120, label: 'Tools' },
  Cloud: { cx: 670, cy: 430, angleOffset: 20, radius: 102, label: 'Cloud' },
};

const CORE_X = 450;
const CORE_Y = 310;

export function SkillsSection() {
  const { portfolio, isAdmin, openAdminModal } = usePortfolio();
  const [activeCategory, setActiveCategory] = useState<SkillCategory | null>(null);
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const categories: SkillCategory[] = ['Languages', 'Frameworks', 'Tools', 'Cloud'];
    return categories.map((cat) => {
      const cfg = HUB_CONFIG[cat];
      const items = portfolio.skills.filter((s) => s.category === cat);
      const count = Math.max(items.length, 1);
      const nodes = items.map((skill, idx) => {
        const spread = Math.min(220, 48 * count);
        const startAngle = cfg.angleOffset - spread / 2;
        const deg = count === 1 ? cfg.angleOffset : startAngle + (idx / (count - 1)) * spread;
        const rad = (deg * Math.PI) / 180;
        return {
          ...skill,
          x: cfg.cx + Math.cos(rad) * cfg.radius,
          y: cfg.cy + Math.sin(rad) * cfg.radius,
        };
      });
      return { category: cat, ...cfg, nodes };
    });
  }, [portfolio.skills]);

  const hoveredSkill = useMemo(
    () => portfolio.skills.find((s) => s.id === hoveredSkillId) || null,
    [portfolio.skills, hoveredSkillId]
  );

  return (
    <section
      id="skills"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#030305] overflow-hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 tech-grid opacity-45" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">04</span>
            Technical Ecosystem
          </span>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => openAdminModal('skills')}
              className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Edit Stack</span>
            </button>
          ) : (
            <span>{portfolio.skills.length} Technologies</span>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
          <h2 className="font-display font-bold tracking-[-0.036em] leading-[1.04] text-[clamp(2.2rem,5vw,4.2rem)] text-[#090B10] dark:text-[#F5F7FA] max-w-3xl">
            An interconnected stack, not a progress bar.
          </h2>
          <div className="text-left lg:text-right font-mono text-xs text-slate-600 dark:text-[#9AA3B5] min-h-[2.6rem]">
            {hoveredSkill ? (
              <>
                <p className="text-[#2563EB] dark:text-[#60A5FA] font-medium">
                  {hoveredSkill.name}
                </p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-[#6D768A] mt-0.5">
                  Cluster · {hoveredSkill.category}
                </p>
              </>
            ) : activeCategory ? (
              <>
                <p className="text-[#090B10] dark:text-white font-medium">{activeCategory}</p>
                <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-[#6D768A] mt-0.5">
                  Click again to show all clusters
                </p>
              </>
            ) : (
              <p className="uppercase tracking-[0.16em] text-[11px]">
                Hover nodes or select a cluster
              </p>
            )}
          </div>
        </div>

        {/* Desktop Interactive SVG Neural Constellation */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="hidden md:block rounded-2xl border border-slate-900/10 dark:border-white/10 bg-white/80 dark:bg-[#07090E]/90 p-6 lg:p-10"
        >
          <svg
            viewBox="0 0 900 620"
            className="w-full h-auto max-h-[600px]"
            role="img"
            aria-label="Interactive technical skills network diagram"
          >
            {/* Subtle orbital background rings */}
            <circle
              cx={CORE_X}
              cy={CORE_Y}
              r="245"
              fill="none"
              className="stroke-slate-900/6 dark:stroke-white/6"
              strokeDasharray="4 8"
            />
            <circle
              cx={CORE_X}
              cy={CORE_Y}
              r="145"
              fill="none"
              className="stroke-slate-900/6 dark:stroke-white/6"
            />

            {/* Curved splines: Core -> Hubs */}
            {layout.map((hub) => {
              const highlighted = !activeCategory || activeCategory === hub.category;
              return (
                <path
                  key={`core-${hub.category}`}
                  d={`M ${CORE_X} ${CORE_Y} Q ${(CORE_X + hub.cx) / 2} ${CORE_Y}, ${hub.cx} ${hub.cy}`}
                  fill="none"
                  className={
                    highlighted
                      ? 'stroke-[#2563EB]/55 dark:stroke-[#3B82F6]/55 transition-all duration-300'
                      : 'stroke-slate-900/8 dark:stroke-white/8 transition-all duration-300'
                  }
                  strokeWidth={activeCategory === hub.category ? 2.2 : 1.3}
                />
              );
            })}

            {/* Lines: Hubs -> Skill Nodes */}
            {layout.map((hub) =>
              hub.nodes.map((node) => {
                const isLit =
                  hoveredSkillId === node.id ||
                  (!hoveredSkillId && (!activeCategory || activeCategory === hub.category));
                return (
                  <line
                    key={`edge-${node.id}`}
                    x1={hub.cx}
                    y1={hub.cy}
                    x2={node.x}
                    y2={node.y}
                    className={
                      hoveredSkillId === node.id
                        ? 'stroke-[#2563EB] dark:stroke-[#60A5FA] transition-all duration-200'
                        : isLit
                          ? 'stroke-slate-900/18 dark:stroke-white/18 transition-all duration-200'
                          : 'stroke-slate-900/5 dark:stroke-white/5 transition-all duration-200'
                    }
                    strokeWidth={hoveredSkillId === node.id ? 2 : 1}
                  />
                );
              })
            )}

            {/* Center Core Node */}
            <g>
              <circle
                cx={CORE_X}
                cy={CORE_Y}
                r="46"
                className="fill-[#090B10] dark:fill-[#0F172A] stroke-[#2563EB] dark:stroke-[#3B82F6]"
                strokeWidth="1.5"
              />
              <text
                x={CORE_X}
                y={CORE_Y - 3}
                textAnchor="middle"
                className="fill-white font-display font-bold text-[13px]"
              >
                STACK
              </text>
              <text
                x={CORE_X}
                y={CORE_Y + 13}
                textAnchor="middle"
                className="fill-[#93C5FD] font-mono text-[9px]"
              >
                BV · 2027
              </text>
            </g>

            {/* Category Hubs */}
            {layout.map((hub) => {
              const selected = activeCategory === hub.category;
              const dimmed = activeCategory && !selected;
              return (
                <g
                  key={`hub-${hub.category}`}
                  onClick={() =>
                    setActiveCategory((prev) => (prev === hub.category ? null : hub.category))
                  }
                  className="cursor-pointer"
                  style={{ opacity: dimmed ? 0.35 : 1, transition: 'opacity 220ms ease' }}
                >
                  <circle
                    cx={hub.cx}
                    cy={hub.cy}
                    r={selected ? 42 : 36}
                    className={
                      selected
                        ? 'fill-[#2563EB] dark:fill-[#3B82F6] transition-all duration-200'
                        : 'fill-white dark:fill-[#111622] stroke-[#2563EB]/60 dark:stroke-[#3B82F6]/60 transition-all duration-200'
                    }
                    strokeWidth="1.4"
                  />
                  <text
                    x={hub.cx}
                    y={hub.cy + 4}
                    textAnchor="middle"
                    className={`font-display font-semibold text-[11px] pointer-events-none ${
                      selected ? 'fill-white' : 'fill-[#090B10] dark:fill-white'
                    }`}
                  >
                    {hub.label}
                  </text>
                </g>
              );
            })}

            {/* Skill Leaf Nodes */}
            {layout.map((hub) =>
              hub.nodes.map((node) => {
                const isHovered = hoveredSkillId === node.id;
                const dimmed =
                  (activeCategory && activeCategory !== hub.category) ||
                  (hoveredSkillId && !isHovered);
                const approxWidth = Math.max(76, node.name.length * 7.4 + 22);
                return (
                  <g
                    key={node.id}
                    onMouseEnter={() => setHoveredSkillId(node.id)}
                    onMouseLeave={() => setHoveredSkillId(null)}
                    className="cursor-pointer"
                    style={{ opacity: dimmed ? 0.25 : 1, transition: 'opacity 200ms ease' }}
                  >
                    <rect
                      x={node.x - approxWidth / 2}
                      y={node.y - 15}
                      width={approxWidth}
                      height={30}
                      rx={15}
                      className={
                        isHovered
                          ? 'fill-[#2563EB] dark:fill-[#3B82F6] stroke-[#93C5FD]'
                          : 'fill-[#F3F4F6] dark:fill-[#0E131D] stroke-slate-900/18 dark:stroke-white/18'
                      }
                      strokeWidth="1"
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      className={`font-mono text-[10.5px] font-medium pointer-events-none ${
                        isHovered ? 'fill-white' : 'fill-[#090B10] dark:fill-[#E5EAF3]'
                      }`}
                    >
                      {node.name}
                    </text>
                  </g>
                );
              })
            )}
          </svg>
        </motion.div>

        {/* Mobile / Compact View: Clean Cluster Index */}
        <div className="md:hidden space-y-6">
          {layout.map((hub) => (
            <div
              key={hub.category}
              className="border-t border-slate-900/12 dark:border-white/12 pt-5"
            >
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="font-display text-lg font-bold text-[#090B10] dark:text-white">
                  {hub.category}
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {hub.nodes.length}
                </span>
              </div>
              <p className="font-mono text-xs leading-relaxed text-slate-700 dark:text-[#B4BDCE]">
                {hub.nodes.map((n) => n.name).join(' · ')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
