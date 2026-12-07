import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.js';
import { keys } from './keys.js';

const get = (path) => () => api.get(path);

export const useTaluks = () =>
  useQuery({ queryKey: keys.taluks, queryFn: get('/api/public/taluks'), staleTime: Infinity });

/** Marking read updates the list at once and rolls back if the server refuses. */
export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      id === 'all'
        ? api.post('/api/notifications/read-all')
        : api.post(`/api/notifications/${id}/read`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: keys.notifications });
      const previous = queryClient.getQueryData(keys.notifications);
      const stamp = new Date().toISOString();
      if (previous) {
        const notifications = previous.notifications.map((n) =>
          id === 'all' || n.id === id ? { ...n, read_at: n.read_at ?? stamp } : n,
        );
        queryClient.setQueryData(keys.notifications, {
          notifications,
          unread: notifications.filter((n) => !n.read_at).length,
        });
      }
      return { previous };
    },
    onError: (_error, _id, context) =>
      queryClient.setQueryData(keys.notifications, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.notifications }),
  });
}

// Farmer
export const useFarmerSelf = () =>
  useQuery({ queryKey: keys.farmer.self, queryFn: get('/api/farmers/me') });
export const useFarmerMitra = () =>
  useQuery({ queryKey: keys.farmer.mitra, queryFn: get('/api/farmers/me/mitra') });
export const useCheckinStatus = () =>
  useQuery({ queryKey: keys.farmer.status, queryFn: get('/api/farmers/me/checkin/status') });
export const useCheckinQuestions = () =>
  useQuery({
    queryKey: keys.farmer.questions,
    queryFn: get('/api/farmers/me/checkin/questions'),
    staleTime: Infinity,
  });
export const useFarmerScores = () =>
  useQuery({ queryKey: keys.farmer.scores, queryFn: get('/api/farmers/me/scores') });
export const useFarmerCase = () =>
  useQuery({ queryKey: keys.farmer.case, queryFn: get('/api/farmers/me/case') });
export const useFarmerDocuments = () =>
  useQuery({ queryKey: keys.farmer.documents, queryFn: get('/api/farmers/me/documents') });
export const useSchemes = (lang) =>
  useQuery({ queryKey: [...keys.farmer.schemes, lang], queryFn: get(`/api/schemes?lang=${lang}`) });

export function useSubmitCheckin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers) => api.post('/api/farmers/me/checkins', { answers }),
    onSuccess: () => {
      for (const key of [
        keys.farmer.status,
        keys.farmer.scores,
        keys.farmer.case,
        keys.farmer.self,
      ]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useSos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/api/farmers/me/sos'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.farmer.case }),
  });
}

// Mitra
export const useMitraSelf = () =>
  useQuery({ queryKey: keys.mitra.self, queryFn: get('/api/mitras/me') });
export const useMitraAnalytics = () =>
  useQuery({ queryKey: keys.mitra.analytics, queryFn: get('/api/mitras/me/analytics') });

const toQuery = (filters) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters ?? {}))
    if (v !== undefined && v !== '') params.set(k, String(v));
  const text = params.toString();
  return text ? `?${text}` : '';
};

export const useMitraCases = (filters) =>
  useQuery({ queryKey: keys.mitra.cases(filters), queryFn: get(`/api/cases${toQuery(filters)}`) });
export const useMitraCase = (id) =>
  useQuery({ queryKey: keys.mitra.caseDetail(id), queryFn: get(`/api/cases/${id}`) });
export const useMitraFarmers = (filters) =>
  useQuery({
    queryKey: keys.mitra.farmers(filters),
    queryFn: get(`/api/mitras/me/farmers${toQuery(filters)}`),
  });
export const useMitraFarmer = (id) =>
  useQuery({ queryKey: keys.mitra.farmer(id), queryFn: get(`/api/mitras/me/farmers/${id}`) });
export const useWellbeing = (id) =>
  useQuery({
    queryKey: keys.mitra.wellbeing(id),
    queryFn: get(`/api/mitras/me/farmers/${id}/wellbeing`),
  });
export const useTasks = () =>
  useQuery({ queryKey: keys.mitra.tasks, queryFn: get('/api/mitras/me/tasks') });
export const useVisits = () =>
  useQuery({ queryKey: keys.mitra.visits, queryFn: get('/api/mitras/me/visits') });
export const useChecklist = () =>
  useQuery({
    queryKey: keys.mitra.checklist,
    queryFn: get('/api/mitras/me/checklist'),
    staleTime: Infinity,
  });

/** Moves a case forward. `action` is acknowledge, contacted, visited or resolve. */
export function useCaseAction(caseId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, note }) =>
      api.post(`/api/cases/${caseId}/${action}`, note ? { note } : {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.mitra.caseDetail(caseId) });
      queryClient.invalidateQueries({ queryKey: ['mitra', 'cases'] });
      queryClient.invalidateQueries({ queryKey: ['mitra', 'analytics'] });
    },
  });
}

// Admin
const qs = (params) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const useAdminAnalytics = (filters) =>
  useQuery({
    queryKey: keys.admin.analytics(filters),
    queryFn: get(`/api/admin/analytics${qs(filters)}`),
  });
export const useAdminTaluks = () =>
  useQuery({ queryKey: keys.admin.taluks, queryFn: get('/api/admin/taluks') });
export const useAdminFarmers = (filters) =>
  useQuery({
    queryKey: keys.admin.farmers(filters),
    queryFn: get(`/api/admin/farmers${qs(filters)}`),
    placeholderData: (previous) => previous,
  });
export const useAdminFarmer = (id) =>
  useQuery({ queryKey: keys.admin.farmer(id), queryFn: get(`/api/admin/farmers/${id}`) });
export const useAdminWellbeing = (id) =>
  useQuery({
    queryKey: keys.admin.wellbeing(id),
    queryFn: get(`/api/admin/farmers/${id}/wellbeing`),
  });
export const useAdminFarmerDocuments = (id) =>
  useQuery({ queryKey: keys.admin.documents(id), queryFn: get(`/api/farmers/${id}/documents`) });
export const useAdminMitras = (filters) =>
  useQuery({
    queryKey: keys.admin.mitras(filters),
    queryFn: get(`/api/admin/mitras${qs(filters)}`),
  });
export const useAdminMitra = (id) =>
  useQuery({ queryKey: keys.admin.mitra(id), queryFn: get(`/api/admin/mitras/${id}`) });
export const useAdminCases = (filters) =>
  useQuery({
    queryKey: keys.admin.cases(filters),
    queryFn: get(`/api/cases${qs(filters)}`),
    placeholderData: (previous) => previous,
  });
export const useAdminCase = (id) =>
  useQuery({ queryKey: keys.admin.caseDetail(id), queryFn: get(`/api/cases/${id}`) });
export const useReassignments = (status) =>
  useQuery({
    queryKey: keys.admin.reassignments(status),
    queryFn: get(`/api/admin/reassignments${qs({ status })}`),
  });
export const useAdminSettings = () =>
  useQuery({ queryKey: keys.admin.settings, queryFn: get('/api/admin/settings') });
export const useAudit = (filters) =>
  useQuery({
    queryKey: keys.admin.audit(filters),
    queryFn: get(`/api/admin/audit${qs(filters)}`),
    placeholderData: (previous) => previous,
  });
export const useBroadcasts = () =>
  useQuery({ queryKey: keys.admin.broadcasts, queryFn: get('/api/admin/broadcasts') });
export const useReports = () =>
  useQuery({ queryKey: keys.admin.reports, queryFn: get('/api/admin/reports') });

/**
 * A write that refreshes every admin list it can change. Pass the request as `request(variables)`.
 * Admin data is small, so refreshing the whole admin tree keeps screens honest without per-key bookkeeping.
 */
export function useAdminMutation(request, { also = [] } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      for (const key of also) queryClient.invalidateQueries({ queryKey: key });
    },
  });
}
