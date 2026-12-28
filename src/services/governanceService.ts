import type {
  AccessRightAction,
  AccessRightModuleKey,
  ArtifactStatus,
  SystemRole,
} from "@/lib/constants";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import type {
  AccessRightsMatrix,
  BusinessStoryArtifact,
  BusinessStoryData,
  DataStoryArtifact,
  DataStoryData,
  DeploymentArtifact,
  DeploymentData,
  FeasibilityArtifact,
  FeasibilityAssessmentData,
  GovernanceReviewArtifact,
  GovernanceReviewData,
  GovernanceSetupArtifact,
  GovernanceSetupData,
  MLProject,
  ModelStoryArtifact,
  ModelStoryData,
  ModuleRights,
  MonitoringArtifact,
  MonitoringData,
  ProblemAnalysisArtifact,
  ProblemAnalysisData,
  RetrainingArtifact,
  RetrainingData,
  RoleAccount,
  TestStoryArtifact,
  TestStoryData,
} from "@/types/governance";

/**
 * Service layer abstracting all data access over the mock Zustand store.
 * Replacing mocks with a real backend API only requires changing implementations here.
 */
export const governanceService = {
  getActiveRole(): SystemRole {
    return useGovernanceStore.getState().activeRole;
  },

  setActiveRole(role: SystemRole): void {
    useGovernanceStore.getState().setActiveRole(role);
  },

  setShowReviewNotes(show: boolean): void {
    useGovernanceStore.getState().setShowReviewNotes(show);
  },

  getRoleAccounts(): RoleAccount[] {
    return useGovernanceStore.getState().roleAccounts;
  },

  addRoleAccount(input: Omit<RoleAccount, "id" | "createdAt">): RoleAccount {
    return useGovernanceStore.getState().addRoleAccount(input);
  },

  getAccessRights(): AccessRightsMatrix {
    return useGovernanceStore.getState().accessRights;
  },

  getModuleRightsForRole(
    role: SystemRole,
    moduleKey: AccessRightModuleKey
  ): ModuleRights {
    return useGovernanceStore.getState().accessRights[role][moduleKey];
  },

  toggleAccessRight(
    role: SystemRole,
    moduleKey: AccessRightModuleKey,
    action: AccessRightAction,
    value: boolean
  ): void {
    useGovernanceStore
      .getState()
      .toggleAccessRight(role, moduleKey, action, value);
  },

  getProjects(): MLProject[] {
    return useGovernanceStore.getState().projects;
  },

  getProjectById(projectId: string): MLProject | undefined {
    return useGovernanceStore
      .getState()
      .projects.find((p) => p.id === projectId);
  },

  addProject(input: {
    title: string;
    primaryClientOwner: string;
    projectManager: string;
  }): MLProject {
    return useGovernanceStore.getState().addProject(input);
  },

  getFeasibilityByProjectId(
    projectId: string
  ): FeasibilityArtifact | undefined {
    return useGovernanceStore.getState().feasibilities[projectId];
  },

  saveFeasibility(
    projectId: string,
    data: FeasibilityAssessmentData,
    nextStatus?: ArtifactStatus
  ): FeasibilityArtifact {
    return useGovernanceStore
      .getState()
      .saveFeasibility(projectId, data, nextStatus);
  },

  createNewFeasibilityVersion(projectId: string): FeasibilityArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewFeasibilityVersion(projectId);
  },

  updateFeasibilityStatus(
    projectId: string,
    status: ArtifactStatus
  ): FeasibilityArtifact | null {
    return useGovernanceStore
      .getState()
      .updateFeasibilityStatus(projectId, status);
  },

  // Section 3: Business Story Cases
  getBusinessStoriesByProjectId(projectId: string): BusinessStoryArtifact[] {
    return useGovernanceStore.getState().businessStories[projectId] ?? [];
  },

  createBusinessStory(projectId: string): BusinessStoryArtifact {
    return useGovernanceStore.getState().createBusinessStory(projectId);
  },

  saveBusinessStory(
    projectId: string,
    storyId: string,
    data: BusinessStoryData,
    nextStatus?: ArtifactStatus
  ): BusinessStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .saveBusinessStory(projectId, storyId, data, nextStatus);
  },

  createNewBusinessStoryVersion(
    projectId: string,
    storyId: string
  ): BusinessStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewBusinessStoryVersion(projectId, storyId);
  },

  updateBusinessStoryStatus(
    projectId: string,
    storyId: string,
    status: ArtifactStatus
  ): BusinessStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .updateBusinessStoryStatus(projectId, storyId, status);
  },

  // Section 4: Governance & Compliance Setup
  getGovernanceSetupByProjectId(
    projectId: string
  ): GovernanceSetupArtifact | undefined {
    return useGovernanceStore.getState().governanceSetups[projectId];
  },

  saveGovernanceSetup(
    projectId: string,
    data: GovernanceSetupData,
    nextStatus?: ArtifactStatus
  ): GovernanceSetupArtifact {
    return useGovernanceStore
      .getState()
      .saveGovernanceSetup(projectId, data, nextStatus);
  },

  createNewGovernanceSetupVersion(
    projectId: string
  ): GovernanceSetupArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewGovernanceSetupVersion(projectId);
  },

  updateGovernanceSetupStatus(
    projectId: string,
    status: ArtifactStatus
  ): GovernanceSetupArtifact | null {
    return useGovernanceStore
      .getState()
      .updateGovernanceSetupStatus(projectId, status);
  },

  // Section 5: Problem Analysis
  getProblemAnalysisByProjectId(
    projectId: string
  ): ProblemAnalysisArtifact | undefined {
    return useGovernanceStore.getState().problemAnalyses[projectId];
  },

  saveProblemAnalysis(
    projectId: string,
    data: ProblemAnalysisData,
    nextStatus?: ArtifactStatus
  ): ProblemAnalysisArtifact {
    return useGovernanceStore
      .getState()
      .saveProblemAnalysis(projectId, data, nextStatus);
  },

  createNewProblemAnalysisVersion(
    projectId: string
  ): ProblemAnalysisArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewProblemAnalysisVersion(projectId);
  },

  updateProblemAnalysisStatus(
    projectId: string,
    status: ArtifactStatus
  ): ProblemAnalysisArtifact | null {
    return useGovernanceStore
      .getState()
      .updateProblemAnalysisStatus(projectId, status);
  },

  // Section 6: Data Story Cases
  getDataStoriesByProjectId(projectId: string): DataStoryArtifact[] {
    return useGovernanceStore.getState().dataStories[projectId] ?? [];
  },

  createDataStory(projectId: string): DataStoryArtifact {
    return useGovernanceStore.getState().createDataStory(projectId);
  },

  saveDataStory(
    projectId: string,
    dataStoryId: string,
    data: DataStoryData,
    nextStatus?: ArtifactStatus
  ): DataStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .saveDataStory(projectId, dataStoryId, data, nextStatus);
  },

  createNewDataStoryVersion(
    projectId: string,
    dataStoryId: string
  ): DataStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewDataStoryVersion(projectId, dataStoryId);
  },

  updateDataStoryStatus(
    projectId: string,
    dataStoryId: string,
    status: ArtifactStatus
  ): DataStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .updateDataStoryStatus(projectId, dataStoryId, status);
  },

  // Section 7: Model Story Cases
  getModelStoriesByProjectId(projectId: string): ModelStoryArtifact[] {
    return useGovernanceStore.getState().modelStories[projectId] ?? [];
  },

  createModelStory(projectId: string): ModelStoryArtifact {
    return useGovernanceStore.getState().createModelStory(projectId);
  },

  saveModelStory(
    projectId: string,
    modelStoryId: string,
    data: ModelStoryData,
    nextStatus?: ArtifactStatus
  ): ModelStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .saveModelStory(projectId, modelStoryId, data, nextStatus);
  },

  createNewModelStoryVersion(
    projectId: string,
    modelStoryId: string
  ): ModelStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewModelStoryVersion(projectId, modelStoryId);
  },

  updateModelStoryStatus(
    projectId: string,
    modelStoryId: string,
    status: ArtifactStatus
  ): ModelStoryArtifact | null {
    return useGovernanceStore
      .getState()
      .updateModelStoryStatus(projectId, modelStoryId, status);
  },

  // Section 8: Test Story Case
  saveTestStory(
    projectId: string,
    data: TestStoryData,
    nextStatus?: ArtifactStatus
  ): TestStoryArtifact {
    return useGovernanceStore.getState().saveTestStory(projectId, data, nextStatus);
  },

  createNewTestStoryVersion(projectId: string): TestStoryArtifact | null {
    return useGovernanceStore.getState().createNewTestStoryVersion(projectId);
  },

  updateTestStoryStatus(
    projectId: string,
    status: ArtifactStatus
  ): TestStoryArtifact | null {
    return useGovernanceStore.getState().updateTestStoryStatus(projectId, status);
  },

  // Section 9: Governance Review
  saveGovernanceReview(
    projectId: string,
    data: GovernanceReviewData,
    nextStatus?: ArtifactStatus
  ): GovernanceReviewArtifact {
    return useGovernanceStore
      .getState()
      .saveGovernanceReview(projectId, data, nextStatus);
  },

  createNewGovernanceReviewVersion(
    projectId: string
  ): GovernanceReviewArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewGovernanceReviewVersion(projectId);
  },

  // Section 10: Deployment
  createDeployment(projectId: string): DeploymentArtifact {
    return useGovernanceStore.getState().createDeployment(projectId);
  },

  saveDeployment(
    projectId: string,
    deploymentId: string,
    data: DeploymentData,
    nextStatus?: ArtifactStatus
  ): DeploymentArtifact | null {
    return useGovernanceStore
      .getState()
      .saveDeployment(projectId, deploymentId, data, nextStatus);
  },

  createNewDeploymentVersion(
    projectId: string,
    deploymentId: string
  ): DeploymentArtifact | null {
    return useGovernanceStore
      .getState()
      .createNewDeploymentVersion(projectId, deploymentId);
  },

  updateDeploymentStatus(
    projectId: string,
    deploymentId: string,
    status: ArtifactStatus
  ): DeploymentArtifact | null {
    return useGovernanceStore
      .getState()
      .updateDeploymentStatus(projectId, deploymentId, status);
  },

  // Section 11: Monitoring
  saveMonitoring(
    projectId: string,
    data: MonitoringData,
    nextStatus?: ArtifactStatus
  ): MonitoringArtifact {
    return useGovernanceStore
      .getState()
      .saveMonitoring(projectId, data, nextStatus);
  },

  createNewMonitoringVersion(projectId: string): MonitoringArtifact | null {
    return useGovernanceStore.getState().createNewMonitoringVersion(projectId);
  },

  // Section 12: Retraining
  sendMonitoringToRetraining(
    projectId: string,
    params: { modelStoryId: string; detectedIssue: string }
  ): RetrainingArtifact {
    return useGovernanceStore
      .getState()
      .sendMonitoringToRetraining(projectId, params);
  },

  saveRetraining(
    projectId: string,
    data: RetrainingData,
    nextStatus?: ArtifactStatus
  ): RetrainingArtifact {
    return useGovernanceStore
      .getState()
      .saveRetraining(projectId, data, nextStatus);
  },

  createNewRetrainingVersion(projectId: string): RetrainingArtifact | null {
    return useGovernanceStore.getState().createNewRetrainingVersion(projectId);
  },

  executeRetraining(projectId: string) {
    return useGovernanceStore.getState().executeRetraining(projectId);
  },

  resetDemoData(): void {
    useGovernanceStore.getState().resetDemoData();
  },
};

