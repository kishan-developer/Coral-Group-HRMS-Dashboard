'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Upload, Settings } from 'lucide-react';
import RecruitmentOverviewWidgets from './components/RecruitmentOverviewWidgets';
import RecruitmentFilters from './components/RecruitmentFilters';
import CandidatesTable from './components/CandidatesTable';
import JobOpeningsSection from './components/JobOpeningsSection';
import CandidateProfileModal from './components/CandidateProfileModal';
import axiosInstance from '@/lib/axiosInstance';

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [jobPosition, setJobPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [experience, setExperience] = useState('');
  const [stage, setStage] = useState('');
  const [source, setSource] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [jobOpenings, setJobOpenings] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecruitmentData = async () => {
    try {
      setLoading(true);
      const [candRes, jobsRes, intRes] = await Promise.allSettled([
        axiosInstance.get('/recruitment/candidates'),
        axiosInstance.get('/recruitment/jobs'),
        axiosInstance.get('/recruitment/interviews'),
      ]);

      if (candRes.status === 'fulfilled') {
        const raw = Array.isArray(candRes.value.data?.data) ? candRes.value.data.data : [];
        setCandidates(
          raw.map((c: any) => ({
            id: c._id || c.id || '',
            name: c.name || '',
            email: c.email || '',
            phone: c.phone || '',
            location: c.location || '',
            education: c.education || '',
            skills: Array.isArray(c.skills) ? c.skills : [],
            notes: Array.isArray(c.notes) ? c.notes : [],
            interviews: Array.isArray(c.interviews) ? c.interviews : [],
            appliedFor: c.appliedFor || c.jobTitle || '',
            department: c.department || '',
            experience: c.experience || '',
            source: c.source || 'website',
            currentStage: c.currentStage || c.status || 'applied',
            hasResume: Boolean(c.resumeUrl),
            resumeUrl: c.resumeUrl || '',
            appliedDate: c.appliedDate
              ? String(c.appliedDate).split('T')[0]
              : c.createdAt
                ? String(c.createdAt).split('T')[0]
                : '',
          }))
        );
      } else {
        setCandidates([]);
      }

      if (jobsRes.status === 'fulfilled') {
        const rawJobs = Array.isArray(jobsRes.value.data?.data) ? jobsRes.value.data.data : [];
        setJobOpenings(
          rawJobs.map((j: any) => ({
            id: j._id || j.id || '',
            title: j.title || '',
            department: typeof j.department === 'object' ? j.department?.name || '' : j.department || '',
            openingsCount: Number(j.openingsCount || j.openings || 1),
            status: j.status === 'closed' ? 'closed' : 'open',
            totalApplicants: Number(j.totalApplicants || 0),
            lastUpdated: j.updatedAt ? String(j.updatedAt).split('T')[0] : '',
          }))
        );
      } else {
        setJobOpenings([]);
      }

      if (intRes.status === 'fulfilled') {
        const rawInts = Array.isArray(intRes.value.data?.data) ? intRes.value.data.data : [];
        setInterviews(rawInts);
      } else {
        setInterviews([]);
      }
    } catch (error) {
      console.error('Error loading recruitment data:', error);
      setCandidates([]);
      setJobOpenings([]);
      setInterviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecruitmentData();
  }, []);

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.appliedFor.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q));

      const matchesPos =
        !jobPosition || c.appliedFor.toLowerCase().replace(/\s+/g, '-') === jobPosition;
      const matchesDept =
        !department || (c.department && c.department.toLowerCase() === department.toLowerCase());
      const matchesExp =
        !experience || (c.experience && c.experience.toLowerCase().includes(experience.toLowerCase()));
      const matchesStage = !stage || c.currentStage === stage;
      const matchesSource = !source || c.source === source;

      return matchesSearch && matchesPos && matchesDept && matchesExp && matchesStage && matchesSource;
    });
  }, [candidates, searchTerm, jobPosition, department, experience, stage, source]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setJobPosition('');
    setDepartment('');
    setExperience('');
    setStage('');
    setSource('');
    setDateRange('');
  };

  const handleViewProfile = async (id: string) => {
    const candidate = candidates.find((c) => c.id === id);
    if (!candidate) return;
    try {
      const { data } = await axiosInstance.get(`/recruitment/candidates/${id}`);
      const detail = data?.data && Object.keys(data.data).length > 0 ? data.data : candidate;
      setSelectedCandidate({
        ...candidate,
        ...detail,
        id: detail._id || detail.id || candidate.id,
        email: detail.email || candidate.email || '-',
        phone: detail.phone || candidate.phone || '-',
        location: detail.location || candidate.location || '-',
        skills: Array.isArray(detail.skills) ? detail.skills : candidate.skills || [],
        education: detail.education || candidate.education || '-',
        notes: Array.isArray(detail.notes) ? detail.notes : candidate.notes || [],
        interviews: Array.isArray(detail.interviews) ? detail.interviews : candidate.interviews || [],
      });
      setIsProfileModalOpen(true);
    } catch (error) {
      console.error('Error fetching candidate details:', error);
      setSelectedCandidate(candidate);
      setIsProfileModalOpen(true);
    }
  };

  const handleMoveStage = async (id: string) => {
    const candidate = candidates.find((c) => c.id === id);
    if (!candidate) return;
    const stages = ['applied', 'screening', 'interview', 'selected', 'offer', 'rejected'];
    const currentIndex = stages.indexOf(candidate.currentStage);
    const nextStage = stages[(currentIndex + 1) % stages.length];
    try {
      await axiosInstance.put(`/recruitment/candidates/${id}`, { currentStage: nextStage });
      fetchRecruitmentData();
    } catch (error) {
      console.error('Error moving stage:', error);
    }
  };

  const handleAssignInterview = async (id: string) => {
    const candidate = candidates.find((c) => c.id === id);
    if (!candidate) return;
    const date = prompt(`Enter interview date for ${candidate.name} (YYYY-MM-DD):`);
    const interviewer = prompt(`Enter interviewer name for ${candidate.name}:`);
    if (date && interviewer) {
      try {
        await axiosInstance.post('/recruitment/interviews', {
          candidateId: id,
          jobId: candidate.jobId || jobOpenings[0]?.id || 'default',
          interviewDate: date,
          interviewer,
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error scheduling interview:', error);
      }
    }
  };

  const handleAddNotes = async (id: string) => {
    const candidate = candidates.find((c) => c.id === id);
    if (!candidate) return;
    const note = prompt(`Add note for ${candidate.name}:`);
    if (note) {
      try {
        await axiosInstance.put(`/recruitment/candidates/${id}`, {
          notes: [...(candidate.notes || []), note],
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error adding note:', error);
      }
    }
  };

  const handleReject = async (id: string) => {
    if (confirm('Are you sure you want to reject this candidate?')) {
      try {
        await axiosInstance.put(`/recruitment/candidates/${id}`, { currentStage: 'rejected' });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error rejecting candidate:', error);
      }
    }
  };

  const handleMoveStageFromModal = async (id: string, nextStage: string) => {
    try {
      await axiosInstance.put(`/recruitment/candidates/${id}`, { currentStage: nextStage });
      fetchRecruitmentData();
    } catch (error) {
      console.error('Error moving stage:', error);
    }
  };

  const handleScheduleInterview = async (id: string) => {
    await handleAssignInterview(id);
  };

  const handleAddNote = async (id: string, note: string) => {
    const candidate = candidates.find((c) => c.id === id);
    if (note && candidate) {
      try {
        await axiosInstance.put(`/recruitment/candidates/${id}`, {
          notes: [...(candidate.notes || []), note],
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error adding note:', error);
      }
    }
  };

  const handleRejectFromModal = async (id: string) => {
    if (confirm('Are you sure you want to reject this candidate?')) {
      try {
        await axiosInstance.put(`/recruitment/candidates/${id}`, { currentStage: 'rejected' });
        setIsProfileModalOpen(false);
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error rejecting candidate:', error);
      }
    }
  };

  const handleCreateJob = async () => {
    const title = prompt('Enter job title:');
    const dept = prompt('Enter department:');
    const description = prompt('Enter job description:');
    const requirements = prompt('Enter requirements:');
    const salary = prompt('Enter salary range:');
    if (title && dept && description && requirements && salary) {
      try {
        await axiosInstance.post('/recruitment/jobs', {
          title,
          department: dept,
          description,
          requirements,
          salary,
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error creating job:', error);
      }
    }
  };

  const handleAddCandidate = async () => {
    const name = prompt('Enter candidate name:');
    const email = prompt('Enter candidate email:');
    const phone = prompt('Enter candidate phone:');
    const appliedFor = prompt('Enter position applied for:');
    if (name && email && phone && appliedFor) {
      try {
        await axiosInstance.post('/recruitment/candidates', {
          name,
          email,
          phone,
          appliedFor,
          jobId: jobOpenings[0]?.id || appliedFor,
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error adding candidate:', error);
      }
    }
  };

  const handleViewApplicants = (jobId: string) => {
    const job = jobOpenings.find((j) => j.id === jobId);
    if (job) {
      setSearchTerm(job.title);
    }
  };

  const handleEditJob = async (jobId: string) => {
    const job = jobOpenings.find((j) => j.id === jobId);
    if (!job) return;
    const newTitle = prompt('Enter new job title:', job.title);
    const newOpenings = prompt('Enter new number of openings:', job.openingsCount.toString());
    if (newTitle && newOpenings) {
      try {
        await axiosInstance.put(`/recruitment/jobs/${jobId}`, {
          title: newTitle,
          openingsCount: parseInt(newOpenings, 10) || job.openingsCount,
        });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error editing job:', error);
      }
    }
  };

  const handleClosePosition = async (jobId: string) => {
    if (confirm('Are you sure you want to close this position?')) {
      try {
        await axiosInstance.put(`/recruitment/jobs/${jobId}`, { status: 'closed' });
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error closing job:', error);
      }
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (confirm('Are you sure you want to delete this job opening?')) {
      try {
        await axiosInstance.delete(`/recruitment/jobs/${jobId}`);
        fetchRecruitmentData();
      } catch (error) {
        console.error('Error deleting job:', error);
      }
    }
  };

  const openJobsCount = jobOpenings.filter((j) => j.status === 'open').length;
  const totalApplicantsCount = candidates.length;
  const shortlistedCount = candidates.filter((c) => c.currentStage === 'screening' || c.currentStage === 'selected').length;
  const interviewsCount = interviews.length || candidates.filter((c) => c.currentStage === 'interview').length;
  const offersCount = candidates.filter((c) => c.currentStage === 'offer').length;
  const hiresCount = candidates.filter((c) => c.currentStage === 'selected').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Recruitment Dashboard</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage job openings and candidate applications</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchRecruitmentData}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Upload className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={handleAddCandidate}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Candidate
          </button>
          <button
            onClick={handleCreateJob}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Job Opening
          </button>
        </div>
      </div>

      {/* Recruitment Overview Widgets */}
      <RecruitmentOverviewWidgets
        openJobsCount={openJobsCount}
        totalApplicantsCount={totalApplicantsCount}
        shortlistedCount={shortlistedCount}
        interviewsCount={interviewsCount}
        offersCount={offersCount}
        hiresCount={hiresCount}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Filters */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <RecruitmentFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              jobPosition={jobPosition}
              onJobPositionChange={setJobPosition}
              department={department}
              onDepartmentChange={setDepartment}
              experience={experience}
              onExperienceChange={setExperience}
              stage={stage}
              onStageChange={setStage}
              source={source}
              onSourceChange={setSource}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              onClearFilters={handleClearFilters}
            />
          </div>

          {/* Candidates Table */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            {loading ? (
              <div className="py-10 text-center text-sm text-zinc-500">Loading candidates...</div>
            ) : (
              <CandidatesTable
                candidates={filteredCandidates}
                onViewProfile={handleViewProfile}
                onMoveStage={handleMoveStage}
                onAssignInterview={handleAssignInterview}
                onAddNotes={handleAddNotes}
                onReject={handleReject}
              />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <JobOpeningsSection
            jobOpenings={jobOpenings}
            onCreateJob={handleCreateJob}
            onViewApplicants={handleViewApplicants}
            onEditJob={handleEditJob}
            onClosePosition={handleClosePosition}
            onDelete={handleDeleteJob}
          />
        </div>
      </div>

      {/* Candidate Profile Modal */}
      <CandidateProfileModal
        candidate={selectedCandidate}
        isOpen={isProfileModalOpen}
        onClose={() => { setIsProfileModalOpen(false); setSelectedCandidate(null); }}
        onMoveStage={handleMoveStageFromModal}
        onScheduleInterview={handleScheduleInterview}
        onAddNote={handleAddNote}
        onReject={handleRejectFromModal}
      />
    </div>
  );
}
