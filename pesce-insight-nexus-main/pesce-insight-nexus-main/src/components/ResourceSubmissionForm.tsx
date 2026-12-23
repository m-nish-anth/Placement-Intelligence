import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { addResource } from '../services/resourceService';
import { toast } from 'sonner';

// Assuming we have a mock alumni ID for now, since auth is complex
const MOCK_ALUMNI_ID = "00000000-0000-0000-0000-000000000000";

type FormData = {
  resource_type: "leetcode" | "github" | "article" | "custom_question";
  url?: string;
  description: string;
};

export const ResourceSubmissionForm: React.FC = () => {
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      resource_type: 'custom_question'
    }
  });
  
  const resourceType = watch("resource_type");
  const [isPending, setIsPending] = useState(false);

  const onSubmit = async (data: FormData) => {
    setIsPending(true);
    try {
      await addResource({
        ...data,
        alumni_id: MOCK_ALUMNI_ID
      });
      toast.success("Resource added successfully!");
      reset();
      
      // Dispatch custom event to trigger reload in the Data Grid component
      window.dispatchEvent(new Event('resource_added'));
      
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 p-6 rounded-xl w-full max-w-lg mx-auto shadow-2xl">
      <h3 className="text-xl font-bold text-slate-100 mb-6">Share Interview Resource</h3>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 flex flex-col">
        
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-1">Resource Type</label>
          <select 
            {...register("resource_type", { required: true })}
            className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 outline-none focus:border-cyan-500 transition-colors"
          >
            <option value="leetcode">LeetCode Problem</option>
            <option value="github">GitHub Repository</option>
            <option value="article">Article / Blog</option>
            <option value="custom_question">Custom Question</option>
          </select>
        </div>

        {resourceType !== 'custom_question' && (
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">URL (Link)</label>
            <input 
              type="url"
              {...register("url", { required: "URL is required for this type" })}
              className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 outline-none focus:border-cyan-500 transition-colors"
              placeholder="https://..."
            />
            {errors.url && <span className="text-red-400 text-xs mt-1">{errors.url.message}</span>}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-400 mb-1">Description / Question</label>
          <textarea 
            {...register("description", { required: "Description is required" })}
            rows={4}
            className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-slate-200 outline-none focus:border-cyan-500 transition-colors resize-none"
            placeholder="What was the question? What is this resource about?"
          />
          {errors.description && <span className="text-red-400 text-xs mt-1">{errors.description.message}</span>}
        </div>

        <button 
          type="submit" 
          disabled={isPending}
          className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-2 rounded-md font-medium transition-colors mt-2 disabled:opacity-50"
        >
          {isPending ? "Verifying & Saving..." : "Share Resource"}
        </button>

      </form>
    </div>
  );
};
