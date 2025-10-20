import React, { createContext, useContext, useState, useCallback } from 'react';
import { useQuery } from 'react-query';
import api from '../services/api';

interface SearchResult {
  id: number;
  type: 'permit' | 'appointment' | 'announcement' | 'user';
  title: string;
  description: string;
  url: string;
  created_at: string;
  status?: string;
  priority?: string;
}

interface SearchContextType {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  isSearching: boolean;
  searchError: string | null;
  performSearch: (query: string) => void;
  clearSearch: () => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return context;
};

export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Search query
  const { data: searchData, isLoading, error } = useQuery(
    ['search', searchQuery],
    async () => {
      if (!searchQuery.trim()) return { results: [] };
      
      const response = await api.get('/search', {
        params: { q: searchQuery }
      });
      return response.data;
    },
    {
      enabled: !!searchQuery.trim(),
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  const performSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setIsSearching(true);
    setSearchError(null);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setSearchError(null);
  }, []);

  // Update results when search data changes
  React.useEffect(() => {
    if (searchData?.results) {
      setSearchResults(searchData.results);
    }
    setIsSearching(isLoading);
    setSearchError(error ? 'Search failed. Please try again.' : null);
  }, [searchData, isLoading, error]);

  const value: SearchContextType = {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    searchError,
    performSearch,
    clearSearch,
  };

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  );
};

export default SearchContext;
