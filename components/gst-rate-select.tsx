import { GST_RATES } from "@/lib/gst/rates";
import { Select } from "@/components/ui/select";

export function GstRateSelect(props: React.ComponentProps<typeof Select>) {
  return (
    <Select {...props}>
      {GST_RATES.map((rate) => (
        <option key={rate} value={rate}>
          {rate}%
        </option>
      ))}
    </Select>
  );
}
