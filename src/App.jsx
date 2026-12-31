import { useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Send,
  File,
  Activity,
  CheckCircle,
  X,
  MessageSquare,
  Copy,
  XCircle,
  Pause,
  Play,
  Square
} from 'lucide-react';
import { useLanDrop } from '@/hooks/useLanDrop'
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// Helper function to format bytes into a human-readable string
function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// Helper function to format time in seconds into a human-readable string
function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

// 8 planetary orbit presets around the Sun
const PLANET_ORBITS = [
 { radius: 155, duration: 24, size: 48, glow: 'rgba(148,163,184,0.55)' }, // Mercury
  { radius: 225, duration: 32, size: 54, glow: 'rgba(251,191,36,0.55)' },  // Venus
  { radius: 295, duration: 40, size: 58, glow: 'rgba(56,189,248,0.6)' },   // Earth
  { radius: 365, duration: 48, size: 52, glow: 'rgba(248,113,113,0.55)' }, // Mars
  { radius: 435, duration: 58, size: 68, glow: 'rgba(251,146,60,0.55)' },  // Jupiter
  { radius: 505, duration: 68, size: 64, glow: 'rgba(234,179,8,0.55)' },   // Saturn
  { radius: 575, duration: 78, size: 56, glow: 'rgba(34,211,238,0.55)' },  // Uranus
  { radius: 645, duration: 90, size: 56, glow: 'rgba(99,102,241,0.6)' }    // Neptune
];

// Generated once at module load — keeps SpaceBackdrop 100% pure
const SPACE_STARS = Array.from({ length: 85 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  size: Math.random() * 2.2 + 1,
  duration: `${(Math.random() * 3 + 2).toFixed(2)}s`,
  delay: `${(Math.random() * 4).toFixed(2)}s`
}));

const SPACE_METEORS = Array.from({ length: 5 }, (_, i) => ({
  id: i,
  top: `${Math.random() * 45}%`,
  left: `${45 + Math.random() * 55}%`,
  duration: `${(Math.random() * 3.5 + 4).toFixed(2)}s`,
  delay: `${(i * 2.6 + Math.random() * 2).toFixed(2)}s`
}));

const SPACE_ASTEROIDS = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  left: `${5 + Math.random() * 90}%`,
  top: `${8 + Math.random() * 84}%`,
  size: Math.round(Math.random() * 12 + 8),
  duration: `${(Math.random() * 12 + 14).toFixed(1)}s`,
  delay: `${(Math.random() * 5).toFixed(1)}s`
}));

const SPACE_BLACK_HOLES = [
  { id: 1, left: '12%', top: '20%', size: 68 },
  { id: 2, left: '86%', top: '76%', size: 84 }
];

function SpaceBackdrop() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {/* Twinkling Starfield */}
      {SPACE_STARS.map((star) => (
        <span
          key={star.id}
          className="space-star"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            '--twinkle-duration': star.duration,
            '--twinkle-delay': star.delay
          }}
        />
      ))}

      {/* Cinematic Black Holes */}
      {SPACE_BLACK_HOLES.map((bh) => (
        <div
          key={bh.id}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center opacity-80"
          style={{ left: bh.left, top: bh.top, width: bh.size, height: bh.size }}
        >
          <div className="blackhole-halo" />
          <div className="blackhole-disk" />
          <div className="blackhole-core" />
        </div>
      ))}

      {/* Shooting Meteors */}
      {SPACE_METEORS.map((m) => (
        <div
          key={m.id}
          className="space-meteor"
          style={{
            top: m.top,
            left: m.left,
            '--meteor-duration': m.duration,
            '--meteor-delay': m.delay
          }}
        />
      ))}

      {/* Floating Asteroids */}
      {SPACE_ASTEROIDS.map((a) => (
        <div
          key={a.id}
          className="space-asteroid opacity-70"
          style={{
            left: a.left,
            top: a.top,
            width: `${a.size}px`,
            height: `${a.size * 0.85}px`,
            '--asteroid-duration': a.duration,
            '--asteroid-delay': a.delay
          }}
        />
      ))}
    </div>
  );
}

function App() {
  const {
    status,
    identity,
    devices,
    requestTransfer,
    incomingRequest,
    setIncomingRequest,
    respondToTransfer,
    transferProgress,
    setTransferProgress,
    sendClipboard,
    incomingClipboard,
    setIncomingClipboard,
    declinedTransfer,
    setDeclinedTransfer,
    sendControl,
    cancelledTransfer,
    setCancelledTransfer
  } = useLanDrop();

  // State for the modal
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const [textToSend, setTextToSend] = useState('');

  // Filter out our own device
  const otherDevices = devices.filter((d) => d.id !== identity.id);
  const peerCount = otherDevices.length;
  // Include your own device in orbit; sort by id so every screen matches
  const allDevices = (devices.some((d) => d.id === identity.id)
    ? devices
    : [identity, ...devices]
  ).sort((a, b) => a.id.localeCompare(b.id));

  const handleSendRequest = () => {
    if (!files || files.length === 0 || !selectedDevice) return;
    requestTransfer(selectedDevice.id, files);
    setSelectedDevice(null);
    setFiles([]);
  };

  return (
    <div className="flex flex-col h-screen space-bg text-zinc-100 overflow-hidden relative">
      <SpaceBackdrop />

      {/* Header */}
      <header className="p-6 flex items-center justify-between z-20 relative">
        <div className="flex items-center space-x-2.5">
          <div className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
          <h1 className="text-xl font-bold tracking-[0.22em] text-zinc-100 uppercase">
            Space Drop
          </h1>
        </div>
        <Badge
          variant="outline"
          className={`backdrop-blur-md bg-zinc-950/60 border-zinc-700/70 ${
            peerCount > 0 ? 'text-cyan-300 border-cyan-500/40 shadow-[0_0_12px_rgba(34,211,238,0.2)]' : 'text-zinc-400'
          }`}
        >
          {status !== 'registered'
            ? 'Establishing Uplink...'
            : peerCount === 0
              ? 'Scanning Sector...'
              : `${peerCount} Planet${peerCount > 1 ? 's' : ''} in Orbit`}
        </Badge>
      </header>

      {/* Floating Decline Alert */}
      {declinedTransfer && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-full max-w-sm z-50 animate-in slide-in-from-top-5 fade-in duration-300 shadow-2xl">
          <Alert variant="destructive" className="bg-red-950/85 backdrop-blur-md border-red-800/80 text-red-100 relative pr-10">
            <XCircle className="h-4 w-4 text-red-400" />
            <AlertTitle>Transfer Declined</AlertTitle>
            <AlertDescription>
              <span className="font-semibold text-cyan-300">
                {devices.find((d) => d.id === declinedTransfer)?.name || 'The receiver'}
              </span>{' '}
              declined your file.
            </AlertDescription>
            <button
              onClick={() => setDeclinedTransfer(null)}
              className="absolute top-3 right-3 text-red-400 hover:text-red-100 transition-colors p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </Alert>
        </div>
      )}

      {/* Floating Cancelled Alert */}
      {cancelledTransfer && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-full max-w-sm z-50 animate-in slide-in-from-top-5 fade-in duration-300 shadow-2xl">
          <Alert variant="destructive" className="bg-red-950/85 backdrop-blur-md border-red-800/80 text-red-100 relative pr-10">
            <XCircle className="h-4 w-4 text-red-400" />
            <AlertTitle>Transfer Stopped</AlertTitle>
            <AlertDescription>
              <span className="font-semibold text-cyan-300">
                {devices.find((d) => d.id === cancelledTransfer)?.name || 'The other device'}
              </span>{' '}
              stopped the transfer.
            </AlertDescription>
            <button
              onClick={() => setCancelledTransfer(null)}
              className="absolute top-3 right-3 text-red-400 hover:text-red-100 transition-colors p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </Alert>
        </div>
      )}

      {/* Solar System Area */}
      <main className="flex-1 flex items-center justify-center relative z-10 overflow-hidden">
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Background Orbital Rings (all 8 planets) */}
          {PLANET_ORBITS.map((orbit, idx) => (
            <div
              key={idx}
              className="orbit-ring"
              style={{
                width: `${orbit.radius * 2}px`,
                height: `${orbit.radius * 2}px`,
                opacity: idx < allDevices.length ? 1 : 0.6
              }}
            />
          ))}

          {/* Central Sun (Local Network Hub) */}
          <div className="relative z-20 flex flex-col items-center justify-center select-none pointer-events-none">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <div className="sun-corona" />
              <div className="w-20 h-20 rounded-full sun-core border border-amber-100/60 relative overflow-hidden">
                <div className="sun-surface" />
              </div>
            </div>
            <div className="mt-2.5 px-3 py-0.5 rounded-full bg-zinc-950/60 backdrop-blur-sm border border-amber-500/30 text-center">
              <p className="text-[10px] uppercase tracking-widest text-amber-300/90 font-medium">
                Local Network
              </p>
            </div>
          </div>

          {/* All Devices Orbiting as Planets (including You) */}
          {allDevices.map((device, index) => {
            const isMe = device.id === identity.id;
            const orbit = PLANET_ORBITS[index % PLANET_ORBITS.length];
            const extraRingOffset = Math.floor(index / PLANET_ORBITS.length) * 38;
            const radius = orbit.radius + extraRingOffset;
            const startAngle = (index * 137.5) % 360;

            return (
              <div
                key={device.id}
                className="planet-track z-30"
                style={{
                  width: `${radius * 2}px`,
                  height: `${radius * 2}px`,
                  '--orbit-duration': `${orbit.duration}s`,
                  '--start-angle': `${startAngle}deg`
                }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto">
                  <button
                    type="button"
                    disabled={isMe}
                    className={`planet-counter flex flex-col items-center group focus:outline-none ${
                      isMe ? 'cursor-default' : 'cursor-pointer'
                    }`}
                    onClick={() => !isMe && setSelectedDevice(device)}
                  >
                    <div
                      className={`relative rounded-full bg-zinc-900/90 flex items-center justify-center overflow-hidden transition-transform duration-200 ${
                        isMe
                          ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#03030a]'
                          : 'border border-white/25 group-hover:scale-110'
                      }`}
                      style={{
                        width: `${orbit.size}px`,
                        height: `${orbit.size}px`,
                        boxShadow: isMe
                          ? '0 0 22px rgba(251, 191, 36, 0.75)'
                          : `0 0 18px ${orbit.glow}`
                      }}
                    >
                      <img
                        src={`https://api.dicebear.com/10.x/planets/svg?seed=${device.name.replace(/\s+/g, '')}`}
                        alt={device.name}
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>

                    <div
                      className={`mt-1.5 px-2.5 py-0.5 rounded-full bg-zinc-950/75 backdrop-blur-sm border text-center whitespace-nowrap transition-colors ${
                        isMe
                          ? 'border-amber-400/60'
                          : 'border-zinc-700/60 group-hover:border-cyan-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <p className="text-xs font-medium text-zinc-100">{device.name}</p>
                        {isMe && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-px rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                            You
                          </span>
                        )}
                      </div>
                      {device.ip_address && (
                        <p className="text-[10px] text-zinc-400">{device.ip_address}</p>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State Text */}
        {otherDevices.length === 0 && (
          <div className="absolute bottom-20 text-center px-4 py-2 rounded-full bg-zinc-950/60 backdrop-blur-sm border border-zinc-800/70 text-zinc-400 text-sm animate-pulse z-20">
            Open Space Drop on other devices to bring planets into your orbit
          </div>
        )}

        {/* Floating Progress Panel */}
        {transferProgress && (
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-full max-w-md bg-zinc-950/85 backdrop-blur-xl border border-zinc-700/70 rounded-2xl p-5 shadow-[0_0_40px_rgba(0,0,0,0.75)] z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
            {/* Floating Action Buttons */}
            {transferProgress.status !== 'completed' ? (
              <div className="absolute -top-4 -right-2 flex space-x-1 bg-zinc-900/95 border border-zinc-700 rounded-full p-1 shadow-lg">
                {transferProgress.status === 'transferring' ? (
                  <button
                    onClick={() => sendControl('pause')}
                    className="p-1.5 text-zinc-400 hover:text-yellow-400 rounded-full hover:bg-zinc-800 transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => sendControl('resume')}
                    className="p-1.5 text-zinc-400 hover:text-green-400 rounded-full hover:bg-zinc-800 transition-colors"
                  >
                    <Play className="w-4 h-4 pl-0.5" />
                  </button>
                )}
                <button
                  onClick={() => sendControl('cancel')}
                  className="p-1.5 text-zinc-400 hover:text-red-400 rounded-full hover:bg-zinc-800 transition-colors"
                >
                  <Square className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setTransferProgress(null)}
                className="absolute -top-3 -right-3 bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-300 rounded-full p-1.5 transition-colors shadow-lg"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-4">
                <div
                  className={`p-3 rounded-full ${
                    transferProgress.status === 'completed'
                      ? 'bg-green-500/20'
                      : transferProgress.status === 'paused' || transferProgress.status === 'pausing'
                        ? 'bg-yellow-500/20'
                        : transferProgress.status === 'saving'
                          ? 'bg-purple-500/20'
                          : 'bg-cyan-500/20'
                  }`}
                >
                  {transferProgress.status === 'completed' ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : transferProgress.status === 'paused' || transferProgress.status === 'pausing' ? (
                    <Pause className="w-5 h-5 text-yellow-400" />
                  ) : transferProgress.status === 'saving' ? (
                    <Activity className="w-5 h-5 text-purple-400 animate-pulse" />
                  ) : (
                    <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
                  )}
                </div>
                <div>
                  <h4 className="text-zinc-100 font-medium tracking-wide truncate max-w-40">
                    {transferProgress.status === 'completed'
                      ? 'Transfer Complete'
                      : transferProgress.status === 'paused'
                        ? 'Paused'
                        : transferProgress.status === 'pausing'
                          ? 'Stopping...'
                          : transferProgress.status === 'saving'
                            ? 'Finalizing file...'
                            : transferProgress.currentFileName || 'Transferring...'}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {formatBytes(transferProgress.transferred)} / {formatBytes(transferProgress.total)}
                  </p>
                </div>
              </div>
              <div className="text-right flex flex-col items-end">
                <span
                  className={`${
                    transferProgress.status === 'completed'
                      ? 'text-green-400'
                      : transferProgress.status === 'paused' || transferProgress.status === 'pausing'
                        ? 'text-yellow-400'
                        : transferProgress.status === 'saving'
                          ? 'text-purple-400'
                          : 'text-cyan-400'
                  } font-bold text-lg`}
                >
                  {transferProgress.percentage}%
                </span>
                {transferProgress.status === 'completed' ? (
                  <p className="text-xs text-zinc-400">Took {formatTime(transferProgress.totalTime)}</p>
                ) : transferProgress.status === 'paused' ? (
                  <p className="text-xs text-zinc-400">Waiting...</p>
                ) : (
                  <p className="text-xs text-zinc-400">
                    {formatBytes(transferProgress.speed)}/s • {formatTime(transferProgress.eta)} left
                  </p>
                )}
              </div>
            </div>
            <Progress
              value={transferProgress.percentage}
              className={`h-2 bg-zinc-800 ${
                transferProgress.status === 'completed'
                  ? '[&>div]:bg-green-500'
                  : transferProgress.status === 'paused' || transferProgress.status === 'pausing'
                    ? '[&>div]:bg-yellow-500'
                    : transferProgress.status === 'saving'
                      ? '[&>div]:bg-purple-500'
                      : '[&>div]:bg-cyan-500'
              }`}
            />
          </div>
        )}
      </main>

      {/* Sender File Transfer Modal */}
      <Dialog
        open={!!selectedDevice}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDevice(null);
            setFiles([]);
            setTextToSend('');
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-zinc-950/95 backdrop-blur-xl border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle>
              Beam to <span className="font-semibold text-cyan-400">{selectedDevice?.name}</span>
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Select files from your device to transmit directly over your local network.
            </DialogDescription>
          </DialogHeader>

          {/* Custom Drag & Drop Zone */}
          <div className="py-4">
            <div
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-zinc-700 bg-zinc-900/50 hover:border-cyan-500/60 hover:bg-zinc-800/50'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  const newFiles = Array.from(e.dataTransfer.files);
                  setFiles((prev) => {
                    const combined = [...prev, ...newFiles];
                    return combined.filter(
                      (file, index, self) =>
                        index === self.findIndex((f) => f.name === file.name && f.size === file.size)
                    );
                  });
                }
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                multiple
                className="hidden"
                id="file-upload"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files) {
                    const newFiles = Array.from(e.target.files);
                    setFiles((prev) => {
                      const combined = [...prev, ...newFiles];
                      return combined.filter(
                        (file, index, self) =>
                          index === self.findIndex((f) => f.name === file.name && f.size === file.size)
                      );
                    });
                    e.target.value = '';
                  }
                }}
              />

              {files?.length === 0 ? (
                <>
                  <div className="relative mb-4">
                    <div className="absolute inset-0 bg-cyan-500/20 rounded-xl transform scale-110 -rotate-12 blur-sm" />
                    <div className="relative bg-zinc-800/90 border border-zinc-700 p-4 rounded-xl shadow-lg">
                      <File className="w-8 h-8 text-cyan-300" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-100">Upload files</h3>
                  <p className="text-sm text-zinc-400 mt-1">Drag & drop or click to browse.</p>
                  <p className="text-xs text-zinc-500 mt-3">Any file format or size supported</p>
                </>
              ) : (
                <div className="flex flex-col items-center space-y-3">
                  <div className="bg-cyan-500/20 p-4 rounded-full">
                    <File className="w-10 h-10 text-cyan-400" />
                  </div>
                  <div>
                    <div className="mt-2 p-3 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-300">
                      <span className="font-semibold text-white">{files.length} file(s)</span> selected.
                    </div>
                    <p className="text-sm text-zinc-500 mt-2">
                      Total: {formatBytes((files || []).reduce((acc, f) => acc + f.size, 0))}
                    </p>
                  </div>
                  <div className="flex space-x-6 mt-3">
                    <p className="text-xs text-cyan-400 hover:underline">Click to add more files</p>
                    <p
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFiles([]);
                      }}
                    >
                      Clear all
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Text/URL Sending Section */}
          <div className="border-t border-zinc-800/70 pt-6 mt-2">
            <label className="text-sm font-medium text-zinc-300 flex items-center mb-3">
              <MessageSquare className="w-4 h-4 mr-2 text-cyan-400" /> Send Text or Link
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={textToSend}
                onChange={(e) => setTextToSend(e.target.value)}
                placeholder="Type a message or paste a URL..."
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              <Button
                disabled={!textToSend}
                onClick={() => {
                  sendClipboard(selectedDevice.id, textToSend);
                  setSelectedDevice(null);
                  setTextToSend('');
                }}
                className="bg-zinc-800 hover:bg-cyan-600 text-white disabled:bg-zinc-900 disabled:text-zinc-600 border border-zinc-700 hover:border-cyan-500 transition-all"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              className="bg-red-500/90 hover:bg-red-600 text-white"
              onClick={() => setSelectedDevice(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={!files || files.length === 0}
              className="bg-cyan-600 hover:bg-cyan-500 text-white disabled:bg-zinc-800 disabled:text-zinc-500"
              onClick={handleSendRequest}
            >
              <Send className="w-4 h-4 mr-2" />
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Incoming Transfer Modal */}
      <Dialog
        open={!!incomingRequest}
        onOpenChange={(open) => {
          if (!open) setIncomingRequest(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-zinc-950/95 backdrop-blur-xl border-zinc-800 text-zinc-100 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Incoming Transmission</DialogTitle>
            <DialogDescription className="text-zinc-400">
              <span className="font-semibold text-cyan-400">
                {devices.find((d) => d.id === incomingRequest?.senderId)?.name || 'A planet'}
              </span>{' '}
              wants to send you {incomingRequest?.files?.length || 0} file(s).
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-cyan-500/20 p-2 rounded-lg">
                  <File className="w-6 h-6 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    {incomingRequest?.files?.length || 0} File(s)
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatBytes(incomingRequest?.totalSize || 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              className="bg-red-500/90 hover:bg-red-600 text-white"
              onClick={() => {
                respondToTransfer(incomingRequest.transferId, false);
                setIncomingRequest(null);
              }}
            >
              Decline
            </Button>
            <Button
              className="bg-cyan-600 hover:bg-cyan-500 text-white"
              onClick={() => {
                respondToTransfer(incomingRequest.transferId, true);
                setIncomingRequest(null);
              }}
            >
              Accept File
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Incoming Clipboard Modal */}
      <Dialog
        open={!!incomingClipboard}
        onOpenChange={(open) => {
          if (!open) setIncomingClipboard(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-zinc-950/95 backdrop-blur-xl border-zinc-800 text-zinc-100 shadow-2xl">
          <DialogHeader>
            <DialogTitle>Incoming Message</DialogTitle>
            <DialogDescription className="text-zinc-400">
              <span className="font-semibold text-cyan-400">
                {devices.find((d) => d.id === incomingClipboard?.senderId)?.name || 'A planet'}
              </span>{' '}
              sent you a snippet.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 overflow-x-auto">
              <p className="text-zinc-200 whitespace-pre-wrap wrap-break-word font-mono text-sm">
                {incomingClipboard?.content}
              </p>
            </div>
          </div>

          <DialogFooter className="sm:justify-end border-t border-zinc-800/70 pt-4 mt-2">
            <Button
              variant="destructive"
              className="text-red-400 hover:text-red-300 hover:bg-red-950 mr-2"
              onClick={() => setIncomingClipboard(null)}
            >
              Dismiss
            </Button>
            <Button
              className="bg-cyan-600 hover:bg-cyan-500 text-white"
              onClick={() => {
                navigator.clipboard.writeText(incomingClipboard.content);
                setIncomingClipboard(null);
              }}
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy to Clipboard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;