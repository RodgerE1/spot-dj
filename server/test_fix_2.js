const axios = require('axios');

async function testTrivia() {
    try {
        const response = await axios.post('http://localhost:3002/api/trivia', {
            artist: 'Jigsaw',
            song: 'Sky High'
        });
        console.log('Generated Text:', response.data.text);

        const text = response.data.text;
        if (text.toLowerCase().startsWith('did you know') || text.toLowerCase().startsWith('here is a fact')) {
            console.error('FAIL: Output starts with forbidden phrase.');
        } else {
            console.log('PASS: Output does not start with forbidden phrase.');
        }

        if (text.includes('(') || text.includes(')') || text.includes('DJ Voice')) {
            console.error('FAIL: Output contains stage directions.');
        } else {
            console.log('PASS: No stage directions found.');
        }

        const wordCount = text.split(' ').length;
        console.log(`Word count: ${wordCount}`);
        if (wordCount > 40) {
            console.warn('WARNING: Text might be too long.');
        } else {
            console.log('PASS: Length seems appropriate.');
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

testTrivia();
