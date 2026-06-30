import React, { useState, useRef } from 'react';

function MediaCapture({ onPhotoCapture, onAudioCapture }) {
  const [cameraActive, setCameraActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const [captureStatus, setCaptureStatus] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // --- HTML5 Video Camera Capture ---
  const startCamera = async () => {
    try {
      setPhotoPreview(null);
      setCaptureStatus('Opening camera...');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setCaptureStatus('Camera active.');
    } catch (err) {
      console.error('Camera access error:', err);
      setCaptureStatus('Failed to access camera: ' + err.message);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (blob) {
          onPhotoCapture(blob);
          const previewUrl = URL.createObjectURL(blob);
          setPhotoPreview(previewUrl);
          setCaptureStatus('Photo captured successfully.');
          stopCamera();
        }
      }, 'image/jpeg', 0.95);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  };

  // --- HTML5 Audio Recording ---
  const startAudioRecording = async () => {
    try {
      setAudioURL(null);
      audioChunksRef.current = [];
      setCaptureStatus('Requesting mic access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        onAudioCapture(blob);
        setAudioURL(URL.createObjectURL(blob));
        setCaptureStatus('Voice note recorded successfully.');
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setCaptureStatus('Recording voice note...');
    } catch (err) {
      console.error('Microphone access error:', err);
      setCaptureStatus('Failed to record audio: ' + err.message);
    }
  };

  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="bg-slate-50/55 border border-slate-200/60 rounded-xl p-5 md:p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h4 className="font-bold text-slate-800 text-sm">Media Recorder Tools</h4>
        {captureStatus && (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
            <span>{captureStatus}</span>
          </div>
        )}
      </div>
      
      {/* HTML5 Camera interface */}
      <div className="space-y-3 pb-5 border-b border-slate-100">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">HTML5 Video Camera</label>
        
        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-2 py-2 px-4 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all shadow-sm"
          >
            <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 011.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0118.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Open Camera</span>
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-xl bg-slate-900 border border-slate-200 max-w-sm aspect-video shadow-inner">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={capturePhoto}
                className="inline-flex items-center gap-1.5 py-1.5 px-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg active:scale-[0.98] transition-all shadow-sm"
              >
                Capture Photo
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 py-1.5 px-3.5 bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold text-xs rounded-lg active:scale-[0.98] transition-all"
              >
                Close Camera
              </button>
            </div>
          </div>
        )}
        
        {/* Hidden canvas used to extract image frames */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {photoPreview && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Captured Preview</p>
            <div className="relative inline-block">
              <img src={photoPreview} alt="Captured preview" className="max-w-[200px] rounded-lg border border-slate-200 shadow-md object-cover" />
            </div>
          </div>
        )}
      </div>

      {/* HTML5 Audio Recorder interface */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Audio Voice Note</label>
        
        {!recording ? (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={startAudioRecording}
              className="group flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 border border-blue-200 text-blue-600 shadow-md shadow-blue-50/50 hover:bg-blue-100 hover:border-blue-300 active:scale-95 transition-all duration-150"
              title="Record Voice Note"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition duration-150" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-700">Record Voice Note</p>
              <p className="text-xs text-slate-400">Click the microphone to start recording</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={stopAudioRecording}
              className="relative flex items-center justify-center w-14 h-14 rounded-full bg-rose-50 border border-rose-200 text-rose-600 shadow-md hover:bg-rose-100 hover:border-rose-300 active:scale-95 transition-all duration-150"
              title="Stop Recording"
            >
              {/* Pulsing ring animation */}
              <span className="absolute inset-0 rounded-full bg-rose-500 opacity-20 animate-ping"></span>
              
              <svg className="w-4 h-4 relative z-10" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="1.5" />
              </svg>
            </button>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></span>
                <span className="text-sm font-bold text-rose-600">Recording...</span>
              </div>
              <p className="text-xs text-slate-400">Click the red button to stop and save note</p>
            </div>
          </div>
        )}

        {audioURL && (
          <div className="mt-4 p-3 bg-slate-100/70 border border-slate-200/50 rounded-xl max-w-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Voice Note Preview</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
                Ready
              </span>
            </div>
            <audio src={audioURL} controls className="w-full h-9 focus:outline-none rounded-lg" />
          </div>
        )}
      </div>
    </div>
  );
}

export default MediaCapture;
