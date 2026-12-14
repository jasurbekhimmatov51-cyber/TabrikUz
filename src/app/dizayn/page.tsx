import {notFound} from "next/navigation";
import Demo from "./demo";

export const metadata = {title:"TabrikUz · Dizayn namunasi", robots:{index:false,follow:false}};

export default function DesignPreview(){
  if(process.env.VERCEL_ENV==="production" || (!process.env.VERCEL_ENV && process.env.NODE_ENV==="production")) notFound();
  return <Demo/>;
}
