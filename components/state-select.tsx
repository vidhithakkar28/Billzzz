import { INDIAN_STATES } from "@/lib/gst/states";
import { Select } from "@/components/ui/select";

export function StateSelect(props: React.ComponentProps<typeof Select>) {
  return (
    <Select {...props}>
      <option value="">Select state...</option>
      {INDIAN_STATES.map((s) => (
        <option key={s.code} value={s.code}>
          {s.name}
        </option>
      ))}
    </Select>
  );
}
