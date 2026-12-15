import Image from "next/image";
import { ArrowRight, Plus } from "lucide-react";
import velocity from "./velocity.webp";
export function Campaign({
  shop,
  preview,
}: {
  shop: () => void;
  preview: () => void;
}) {
  return (
    <section className="campaign">
      <Image
        src={velocity}
        preload
        unoptimized
        alt="Neon lime Velocity turf boot on a floodlit football pitch"
        className="scene"
      />
      <div className="wrap relative">
        <div className="campaignCopy">
          <div className="kicker">
            <i className="stripes" /> VELOCITY TF
          </div>
          <h1>
            OWN THE
            <br />
            <span>PITCH.</span>
          </h1>
          <button className="action" onClick={shop}>
            Shop turf boots <ArrowRight size={20} />
          </button>
        </div>
      </div>
      <button
        className="spot"
        aria-label="Quick shop Velocity TF"
        onClick={preview}
      >
        <Plus size={22} strokeWidth={2.5} />
      </button>
    </section>
  );
}
