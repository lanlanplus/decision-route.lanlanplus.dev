import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "决策路线｜把决定留给状态好的时候",
  description: "一款用最低动作和路线打卡，把决策与执行分开的轻量工具。",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
