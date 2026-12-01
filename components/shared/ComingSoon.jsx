import { LuHammer } from "react-icons/lu";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/states";

// Placeholder for pages a later step of the upgrade will build.
export default function ComingSoon({ title, step, children }) {
    return (
        <>
            <PageHeader title={title} />
            <EmptyState icon={LuHammer} title={`${title} is not built yet`}>{children} Planned for Step {step}.</EmptyState>
        </>
    );
}
