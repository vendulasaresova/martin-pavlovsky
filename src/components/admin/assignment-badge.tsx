import { Badge } from "@/design-system/atoms/badge";

const STATUS_VARIANT = {
  active: "default",
  paused: "secondary",
  ended: "outline",
} as const;

const STATUS_LABEL = {
  active: "aktivní",
  paused: "pozastaveno",
  ended: "ukončeno",
} as const;

export function AssignmentBadge({
  serviceName,
  status,
}: {
  serviceName: string;
  status: keyof typeof STATUS_VARIANT;
}) {
  return (
    <Badge variant={STATUS_VARIANT[status]}>
      {serviceName}
      {status !== "active" && ` · ${STATUS_LABEL[status]}`}
    </Badge>
  );
}
