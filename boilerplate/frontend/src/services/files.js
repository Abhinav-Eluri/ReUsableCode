import api from './api';

export const fileService = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/files/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  list: () => {
    return api.get('/files/');
  },
  
  delete: (id) => {
    return api.delete(`/files/${id}/`);
  },

  search: (query) => {
    return api.get(`/search/?q=${query}`);
  }
};
