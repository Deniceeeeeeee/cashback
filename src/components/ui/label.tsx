export function Label(props: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className={`mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400 ${props.className ?? ""}`} />;
}
