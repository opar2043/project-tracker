import { notFound } from "next/navigation";
import { LuInbox } from "react-icons/lu";
import { AvatarStack } from "@/components/shared/Avatars";
import DataTable from "@/components/shared/DataTable";
import HealthDot from "@/components/shared/HealthDot";
import PageHeader from "@/components/shared/PageHeader";
import { ProgressBar } from "@/components/shared/ProgressBar";
import StatCard from "@/components/shared/StatCard";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { Badge, CountBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Component gallery with made-up values. Development only.
export default function DesignPage() {
    if (process.env.NODE_ENV === "production") notFound();
    return (
        <div className="space-y-8">
            <PageHeader title="Design system" description="Sample values, visible in development only." />
            <div className="grid gap-5 md:grid-cols-3">
                <StatCard label="My Open Issues" value={18} series={[9, 11, 10, 13, 12, 15, 14, 13, 16, 15, 17, 16, 19, 18]} />
                <StatCard label="Assigned to Me" value={7} series={[7, 7, 7, 7, 7, 7, 7]} />
                <StatCard label="Overdue" value={3} alert series={[6, 5, 5, 4, 5, 4, 3]} />
            </div>
            <div className="flex flex-wrap gap-2">{["neutral", "info", "success", "warning", "danger", "primary"].map((tone) => <Badge key={tone} tone={tone}>{tone}</Badge>)}<CountBadge count={12} /></div>
            <div className="flex flex-wrap gap-2"><Button>Primary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button variant="destructive">Delete</Button><Button disabled>Disabled</Button></div>
            <div className="flex flex-wrap items-center gap-6 text-foreground"><HealthDot health="green" /><HealthDot health="amber" /><HealthDot health="red" /><AvatarStack people={["Rafi Ahmed", "Mina Das", "Jon Roy", "Lia Sen", "Omar Ali"].map((name) => ({ id: name, name }))} /><ProgressBar value={62} className="w-48" /></div>
            <DataTable label="Sample" rows={[{ id: 1, name: "Login page times out" }, { id: 2, name: "Report total is wrong" }]} columns={[{ key: "id", header: "ID" }, { key: "name", header: "Title" }]} />
            <CardGridSkeleton />
            <div className="grid gap-5 md:grid-cols-2"><EmptyState icon={LuInbox} title="Nothing here yet" action={<Button size="sm">Add one</Button>}>A short hint about what to do.</EmptyState><ErrorState message="Something went wrong." /></div>
        </div>
    );
}
