import Image from "next/image";
import gear0 from "@/modules/store/components/(catalog)/0.webp";
import gear1 from "@/modules/store/components/(catalog)/1.webp";
import gear2 from "@/modules/store/components/(catalog)/2.webp";
import gear3 from "@/modules/store/components/(catalog)/3.webp";
import gear4 from "@/modules/store/components/(catalog)/4.webp";
import gear5 from "@/modules/store/components/(catalog)/5.webp";
import gear6 from "@/modules/store/components/(catalog)/6.webp";
import gear7 from "@/modules/store/components/(catalog)/7.webp";
const photos = [gear0, gear1, gear2, gear3, gear4, gear5, gear6, gear7];
export function Gear({ design, name }: { design: number; name: string }) {
  return <Image className="gear" alt={name} src={photos[design]} unoptimized />;
}
