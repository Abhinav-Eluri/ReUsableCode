import api from './api';

/**
 * Report an issue to the platform
 * @param {Object} issueData - The issue data
 * @param {string} issueData.title - Issue title
 * @param {string} issueData.description - Issue description
 * @param {string} issueData.category - Issue category (bug, feature, question, other)
 * @param {File} [issueData.screenshot] - Optional screenshot file
 * @returns {Promise} The API response
 */
export const reportIssue = async (issueData) => {
  const formData = new FormData();
  
  Object.keys(issueData).forEach(key => {
    if (issueData[key] !== null && issueData[key] !== undefined) {
      formData.append(key, issueData[key]);
    }
  });
  
  const response = await api.post('/issues/report/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  
  return response.data;
};
