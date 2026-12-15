import { Composition } from "remotion";
import { OvronPromo, TOTAL_PROMO_FRAMES } from "./OvronPromo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="OvronPromo"
      component={OvronPromo}
      durationInFrames={TOTAL_PROMO_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
