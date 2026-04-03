// Test API endpoints
const testAPI = async () => {
  try {
    // Test learning path endpoint
    const response = await fetch('http://localhost:5000/api/learning-path/my-path', {
      headers: {
        'Authorization': 'Bearer test-token',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);
    
    const text = await response.text();
    console.log('Response text:', text.substring(0, 200));
    
    if (response.headers.get('content-type')?.includes('application/json')) {
      const json = JSON.parse(text);
      console.log('JSON response:', json);
    } else {
      console.log('Non-JSON response received');
    }
  } catch (error) {
    console.error('API test error:', error);
  }
};

testAPI();
