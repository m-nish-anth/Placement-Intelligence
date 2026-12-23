import { createFileRoute } from '@tanstack/react-router'
import { ResourceDataGrid } from '../../components/ResourceDataGrid'
import { ResourceSubmissionForm } from '../../components/ResourceSubmissionForm'

export const Route = createFileRoute('/_dashboard/interview-prep')({
  component: InterviewPrepComponent,
})

function InterviewPrepComponent() {
  return (
    <div className="flex flex-col w-full min-h-screen p-6 md:p-10 space-y-10 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Alumni Resource Hub</h1>
        <p className="text-slate-400 max-w-3xl">
          A centralized repository of interview questions, system design articles, and LeetCode problems crowdsourced by our alumni network.
        </p>
      </div>

      <div className="flex flex-col xl:flex-row gap-10">
        
        {/* Main Grid Area */}
        <div className="flex-1 order-2 xl:order-1">
          <ResourceDataGrid />
        </div>

        {/* Sidebar / Form Area */}
        <div className="w-full xl:w-[400px] flex-shrink-0 order-1 xl:order-2">
          <div className="sticky top-10">
            <ResourceSubmissionForm />
          </div>
        </div>

      </div>
    </div>
  )
}
