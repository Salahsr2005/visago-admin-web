import { api } from './src/lib/api';

async function test() {
  try {
    const res = await api.get('/destination');
    console.log('GET /destination successful', res.length);
    
    // Try to create a dummy destination
    const dummy = {
      country: "Test Country " + Date.now(),
      serviceTypeId: "9e6f0af8-5ddb-4f53-bda8-499bcd37ccc3", // From postman doc
      requiredDocs: { "test": true },
      timelineMilestones: { "step": "done" },
      feeAmount: 1,
      feeCurrency: "DZD",
      daysMin: 1,
      daysMax: 2
    };
    
    const postRes = await api.post('/destination', dummy);
    console.log('POST /destination successful', postRes);
  } catch (err: any) {
    console.error('API Test Error:', err.status, err.message);
  }
}

test();
