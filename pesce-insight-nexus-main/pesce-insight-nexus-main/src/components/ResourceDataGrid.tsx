import React, { useState, useEffect } from 'react';
import { fetchResources, Resource } from '../services/resourceService';

export const ResourceDataGrid: React.FC = () => {
  const [filterType, setFilterType] = useState<string>('all');
  const [resources, setResources] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setIsError(false);
      try {
        const data = await fetchResources(filterType !== 'all' ? { resource_type: filterType } : undefined);
        setResources(data);
      } catch (e) {
        setIsError(true);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();

    // Listen for new submissions to trigger refetch
    const handleRefresh = () => loadData();
    window.addEventListener('resource_added', handleRefresh);
    return () => window.removeEventListener('resource_added', handleRefresh);
  }, [filterType]);

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'leetcode': return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
      case 'github': return 'bg-slate-700/50 text-slate-300 border-slate-600';
      case 'article': return 'bg-blue-500/20 text-blue-300 border-blue-500/50';
      case 'custom_question': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
      default: return 'bg-slate-800 text-slate-300';
    }
  };

  return (
    <div className="flex flex-col w-full h-full space-y-6">
      
      {/* Filters */}
      <div className="flex space-x-3 items-center bg-slate-900/50 p-3 rounded-lg border border-slate-800 w-max">
        <span className="text-slate-400 text-sm font-medium mr-2">Filter:</span>
        {['all', 'leetcode', 'github', 'article', 'custom_question'].map(type => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-1 text-sm rounded-full capitalize transition-all ${
              filterType === type 
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/50' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
            }`}
          >
            {type.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center text-slate-400 py-20 animate-pulse">Loading resources...</div>
      ) : isError ? (
        <div className="text-center text-red-400 py-20">Failed to load resources. Is the backend running?</div>
      ) : resources?.length === 0 ? (
        <div className="text-center text-slate-500 py-20">No resources found for this category.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {resources?.map((res: Resource) => (
            <div key={res.id} className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-xl p-5 hover:border-slate-600 transition-colors group flex flex-col h-full shadow-lg">
              <div className="flex justify-between items-start mb-3">
                <span className={`px-2 py-1 text-xs font-semibold rounded-md border capitalize ${getBadgeColor(res.resource_type)}`}>
                  {res.resource_type.replace('_', ' ')}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(res.created_at).toLocaleDateString()}
                </span>
              </div>
              
              <p className="text-slate-200 text-sm flex-grow leading-relaxed mt-2 line-clamp-4">
                {res.description}
              </p>
              
              {res.url && (
                <a 
                  href={res.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-4 text-cyan-400 hover:text-cyan-300 text-sm font-medium flex items-center group-hover:underline w-max"
                >
                  View Resource &rarr;
                </a>
              )}
            </div>
          ))}
        </div>
      )}
      
    </div>
  );
};
