"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ProjectDialog from "@/components/ProjectDialog";
import { Button } from "@/components/ui/button";

export default function NewProjectButton(props) {
    const router = useRouter();
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button {...props} disabled={!user} onClick={() => setOpen(true)}><LuPlus aria-hidden />New project</Button>
            <ProjectDialog
                open={open}
                onOpenChange={setOpen}
                ownerId={user?.id}
                onSaved={(project) => {
                    toast.success("Project created.");
                    setOpen(false);
                    router.push(`/projects/${project.id}`);
                }}
            />
        </>
    );
}
