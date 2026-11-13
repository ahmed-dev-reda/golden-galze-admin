import { LucideIcon } from "lucide-react/types";
import { Card, CardDescription, CardHeader, CardTitle } from "../ui/card";

export default function InfoCard({
  title,
  icon,
  value,
}: {
  title: string;
  icon: LucideIcon;
  value: number;
}) {
  const Icon = icon;
  return (
    <Card className="flex-1 basis-sm">
      <CardHeader className="pr-4">
        <CardTitle className="flex gap-2">
          <Icon className="bg-green-500/35 text-green-500 rounded-md p-1" />
          <span className="text-lg font-medium text-gray-300/90">{title}</span>
        </CardTitle>
      </CardHeader>
      <CardDescription className="font-bold text-white text-xl pr-4">
        {value}
      </CardDescription>
    </Card>
  );
}
