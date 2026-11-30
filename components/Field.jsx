import { Label } from "@/components/ui/label";

export default function Field({ id, label, hint, children }) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && <p className="text-xs text-zinc-500">{hint}</p>}
        </div>
    );
}
