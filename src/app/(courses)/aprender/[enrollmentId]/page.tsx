import LearningPage from '@/components/courses/LearningPage'
export default async function Page({params}:{params:Promise<{enrollmentId:string}>}){
 return <LearningPage enrollmentId={(await params).enrollmentId}/>
}
