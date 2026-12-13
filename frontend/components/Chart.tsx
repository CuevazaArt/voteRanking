"use client";
import dynamic from "next/dynamic";

// ECharts solo corre en el navegador.
const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });
export default ReactECharts;
