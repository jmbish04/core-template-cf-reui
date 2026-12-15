/**
 * Device drawings from Eldora UI (macbook-pro, ipad, iphone-17-pro), with 2 changes:
 *
 * 1. The page picture is a normal child on top of the drawing, not an SVG `<image>`. All 3
 *    originals clip with the same id, so on 1 page the tablet and the phone get the laptop's
 *    shape. An SVG image also never loads lazily, and `/design` can list 20 pages in a car.
 * 2. The picture starts below the camera. The drawings put the camera over the page's header.
 */
import type { CSSProperties, ReactNode } from "react";

import type { Client } from "@/components/design/types";

import ipad from "@/components/eldoraui/ipad.svg?url";
import iphone from "@/components/eldoraui/iphone-17-pro.svg?url";
import macbook from "@/components/eldoraui/macbook-pro.svg?url";
import { cn } from "@/lib/utils";

type Box = { x: number; y: number; width: number; height: number };

/** `device` is the drawing without its empty margin. `screen` is where the page shows. */
const DEVICES: Record<Client, { art: string; device: Box; screen: Box; corners: string }> = {
  desktop: {
    art: macbook,
    device: { x: 19, y: 13, width: 612, height: 374 },
    screen: { x: 74.52, y: 30.8, width: 501.22, height: 314.37 },
    corners: "rounded-b-[1%]",
  },
  tablet: {
    art: ipad,
    device: { x: 15, y: 13, width: 490, height: 374 },
    screen: { x: 31.37, y: 28.47, width: 457.25, height: 342.87 },
    corners: "rounded-[2.1%/2.8%]",
  },
  mobile: {
    art: iphone,
    device: { x: 3, y: 4, width: 194, height: 392 },
    screen: { x: 14.08, y: 37.2, width: 171.98, height: 350 },
    corners: "rounded-b-[14.3%_7%]",
  },
};

/** Puts `children` on the screen of the client's device. The width comes from `className`. */
export function DeviceFrame({
  client,
  children,
  className,
}: {
  client: Client;
  children: ReactNode;
  className?: string;
}) {
  const { art, device, screen, corners } = DEVICES[client];
  const place: CSSProperties = {
    left: `${((screen.x - device.x) / device.width) * 100}%`,
    top: `${((screen.y - device.y) / device.height) * 100}%`,
    width: `${(screen.width / device.width) * 100}%`,
    height: `${(screen.height / device.height) * 100}%`,
  };
  return (
    <div className={cn("relative w-full", className)}>
      <img
        src={art}
        width={device.width}
        height={device.height}
        alt=""
        className="block h-auto w-full"
      />
      <div className={cn("bg-muted absolute overflow-hidden", corners)} style={place}>
        {children}
      </div>
    </div>
  );
}
