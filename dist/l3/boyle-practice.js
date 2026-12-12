import {practice as cylinder} from './gas-practice.js?v=94';

export const practice = {
  ...cylinder,
  id: 'boyle',
  name: ['Kiểm chứng định luật Boyle bằng xi lanh kín', 'Test Boyle’s law with a sealed cylinder'],
  prompt: ['Giữ nguồn ổn nhiệt ở 300 K. Kéo pít-tông tới từng vị trí rồi đọc áp kế và thang thể tích.', 'Keep the thermostat at 300 K. Move the piston to each position, then read the pressure gauge and volume scale.'],
  task: ['Dự đoán áp suất đổi thế nào khi thể tích giảm một nửa. Ghi ít nhất bốn cặp p–V, gồm một cặp có thể tích gần gấp đôi nhau. Vẽ p theo 1/V rồi so sánh tích pV giữa các lần nén và giãn.', 'Predict what happens to the pressure when the volume is halved. Record at least four p–V pairs, including two volumes close to a two-to-one ratio. Plot p against 1/V and compare pV during compression and expansion.'],
  limitations: ['Khí lí tưởng trong xi lanh kín và quá trình đủ chậm để giữ nhiệt độ không đổi. Độ chia áp kế là 0,1 kPa và độ chia thể tích là 0,01 L. Nghịch đảo thể tích lấy từ vạch thể tích đã đọc.', 'Ideal gas in a sealed cylinder, moved slowly enough to maintain a constant temperature. Gauge resolution is 0.1 kPa and volume resolution is 0.01 L. Reciprocal volume is calculated from the observed volume.'],
  columns: [
    {key:'inverseVolume',label:['Nghịch đảo thể tích','Reciprocal volume'],unit:'L⁻¹'},
    {key:'pressureKPa',label:['Áp suất','Pressure'],unit:'kPa'},
    {key:'volumeL',label:['Thể tích','Volume'],unit:'L'}
  ],
  measure(state) {
    const reading = cylinder.measure(state);
    if (!reading) return null;
    const {pressureKPa, volumeL} = reading;
    return {inverseVolume: 1 / volumeL, pressureKPa, volumeL};
  }
};
