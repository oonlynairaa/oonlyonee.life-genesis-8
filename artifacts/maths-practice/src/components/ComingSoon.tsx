interface ComingSoonProps {
  description: string;
}

export function ComingSoon({ description }: ComingSoonProps) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-20 px-8 text-center max-w-md mx-auto w-full gap-5">
      <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-muted-foreground/25 border border-muted-foreground/12 px-3.5 py-1 rounded-full">
        Coming soon
      </span>
      <p className="font-sans text-sm text-muted-foreground/45 leading-relaxed">
        {description}
      </p>
    </div>
  );
}
