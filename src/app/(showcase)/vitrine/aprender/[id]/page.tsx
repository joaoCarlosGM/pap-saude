import LearningPage from '@/components/courses/LearningPage'
import {localClinicalLab} from '@/lib/r03-lab'
import {notFound} from 'next/navigation';
import {requireCommercialPageSession} from '@/server/demo/commercial-page-session';
import {demoCourses} from '@/features/vitrine-premium/courses/data';
import Unavailable from '@/features/vitrine-premium/components/layout/ShowcaseUnavailable';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){await requireCommercialPageSession({workspace:true});const {id}=await params;
 if(Object.keys(await searchParams).length)notFound()
 if(localClinicalLab())return <LearningPage enrollmentId={id} workspacePrefix="/vitrine"/>
 if(!demoCourses.some(c=>c.id===id)||Object.keys(await searchParams).length)notFound();return <Unavailable feature="Cursos"/>;}
