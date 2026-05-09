export class AudioManager {
  constructor() {
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
    this.mediaElementSource = null;
    this.micSource = null;
    this.dataArray = null;
    this.isMic = false;
    this.stream = null;
  }

  init(audioElement) {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    this.disconnectCurrent();
    this.isMic = false;
    
    if (!this.analyser) {
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048; // High resolution
    }
    
    if (!this.mediaElementSource) {
      this.mediaElementSource = this.audioContext.createMediaElementSource(audioElement);
    }
    
    this.source = this.mediaElementSource;
    this.source.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);

    const bufferLength = this.analyser.frequencyBinCount;
    if (!this.dataArray || this.dataArray.length !== bufferLength) {
      this.dataArray = new Uint8Array(bufferLength);
    }
  }

  async initMicrophone() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      this.disconnectCurrent();
      this.stream = newStream;
      this.isMic = true;

      if (!this.analyser) {
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
      }

      this.micSource = this.audioContext.createMediaStreamSource(this.stream);
      this.source = this.micSource;
      this.source.connect(this.analyser);
      
      // Connect to a muted gain node and then destination to ensure the browser processes it
      if (!this.muteNode) {
        this.muteNode = this.audioContext.createGain();
        this.muteNode.gain.value = 0.0001;
        this.muteNode.connect(this.audioContext.destination);
      }
      this.analyser.connect(this.muteNode);
      
      const bufferLength = this.analyser.frequencyBinCount;
      if (!this.dataArray || this.dataArray.length !== bufferLength) {
        this.dataArray = new Uint8Array(bufferLength);
      }
      
      return true;
    } catch (err) {
      console.error('Error accessing microphone:', err);
      return false;
    }
  }

  disconnectCurrent() {
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }

  update() {
    if (!this.analyser || !this.dataArray) return null;
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    // Calculate bands (Bass, Mid, High)
    let bass = 0;
    let mid = 0;
    let high = 0;
    
    const bufferLength = this.dataArray.length;
    
    for (let i = 0; i < bufferLength; i++) {
      const val = this.dataArray[i];
      if (i < bufferLength * 0.1) {
        bass += val;
      } else if (i < bufferLength * 0.5) {
        mid += val;
      } else {
        high += val;
      }
    }
    
    const bassCount = bufferLength * 0.1;
    const midCount = bufferLength * 0.4;
    const highCount = bufferLength * 0.5;
    
    return {
      bass: bass / bassCount / 255,
      mid: mid / midCount / 255,
      high: high / highCount / 255,
      raw: this.dataArray
    };
  }
}
