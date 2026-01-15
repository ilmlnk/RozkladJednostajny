import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, HostListener, inject, NgZone, OnDestroy, ViewChild} from '@angular/core';
import {DistributionType} from '../../enums/distribution-type.enum';
import {DistributionEngineService} from '../../services/distribution-engine.service';
import {Server} from '../../model/server';

@Component({
  selector: 'project-app-visualizer',
  imports: [],
  templateUrl: './app-visualizer.html',
  styleUrl: './app-visualizer.css',
})
export class AppVisualizer implements AfterViewInit, OnDestroy {
  @ViewChild('mainCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  public currentMode: DistributionType = DistributionType.Uniform;
  public engine = inject(DistributionEngineService);
  public isPaused = false;
  public isLoadBalancerMode = false;
  public servers: Server[] = [];

  private readonly MAX_SAMPLES = 60000;
  private ctx!: CanvasRenderingContext2D;
  private animationId: number | null = null;
  private isRunning = true;
  private particles: Array<{ x: number, y: number, speed: number }> = [];
  private _ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);
  private frameCount = 0;

  ngAfterViewInit() {
    this.resizeCanvas();
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.initServers();

    this._ngZone.runOutsideAngular(() => {
      this.animate();
    });
  }

  @HostListener('window:resize')
  onResize() {
    this.resizeCanvas();
    this.reset();
    this.initServers();
  }

  private resizeCanvas() {
    if (this.canvasRef) {
      const canvas = this.canvasRef.nativeElement;
      const container = canvas.parentElement;
      if (container) {
        const width = Math.min(container.clientWidth, 800);
        canvas.width = width;
        canvas.height = width * 0.6;
      }
    }
  }

  ngOnDestroy() {
    this.stop();
  }

  reset() {
    this.engine.reset();
    this.particles = [];
    this.servers.forEach(s => {
      s.cpuLoad = 0;
      s.ramLoad = 0;
    });
  }

  setDistributionMode(mode: DistributionType) {
    this.currentMode = mode;
    this.isLoadBalancerMode = false;
    this.reset();
  }

  enableLoadBalancerMode() {
    this.currentMode = DistributionType.Uniform;
    this.isLoadBalancerMode = true;
    this.reset();
    this.initServers();
  }

  private initServers() {
    if (!this.canvasRef) return;
    const w = this.canvasRef.nativeElement.width;
    const h = this.canvasRef.nativeElement.height;
    const serverCount = 4;
    const spacing = w / serverCount;

    this.servers = Array.from({ length: serverCount }).map((_, i) => ({
      x: i * spacing + spacing / 2 - 30,
      y: h - 80,
      width: 60,
      height: 70,
      cpuLoad: 0,
      ramLoad: 0
    }));
  }

  togglePause() {
    this.isPaused = !this.isPaused;
  }

  private animate() {
    if (!this.isRunning) {
      return;
    }

    const samplesPerFrame = this.isLoadBalancerMode ? 2 : 10;
    if (!this.isPaused && this.engine.totalSamples < this.MAX_SAMPLES) {
      for (let i = 0; i < samplesPerFrame; i++) {
        const { val } = this.engine.generateSample(this.currentMode);

        this.particles.push({
          x: val * this.canvasRef.nativeElement.width,
          y: 0,
          speed: Math.random() * 3 + 2
        });
      }
    }

    const w = this.canvasRef.nativeElement.width;
    const h = this.canvasRef.nativeElement.height;
    this.ctx.fillStyle = '#2c3e50';
    this.ctx.fillRect(0, 0, w, h);

    this.ctx.fillStyle = this.currentMode === DistributionType.Uniform ? '#3498db' : '#f1c40f';

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.y += p.speed;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      this.ctx.fill();
      const limitY = this.isLoadBalancerMode ? h - 90 : h / 2;

      if (p.y > limitY) {
        if (this.isLoadBalancerMode) {
          this.handleServerHit(p.x);
        }
        this.particles.splice(i, 1);
      }
    }

    if (this.isLoadBalancerMode) {
      this.drawLoadBalancer(w, h);
    } else {
      this.drawHistogram(w, h);
    }

    this.frameCount++;

    if (this.frameCount % 10 === 0) {
      this.cdr.detectChanges();
    }

    this.animationId = requestAnimationFrame(() => this.animate());
  }

  private drawHistogram(w: number, h: number) {
    const bins = this.engine.bins;
    const maxVal = this.engine.maxBinValue;
    const binW = w / bins.length;

    for (let i = 0; i < bins.length; i++) {
      const barH = (bins[i] / maxVal) * (h * 0.4);
      this.ctx.fillStyle = this.currentMode === DistributionType.Uniform
        ? 'rgba(52, 152, 219, 0.8)'
        : 'rgba(241, 196, 15, 0.8)';

      this.ctx.fillRect(i * binW, h, binW - 1, -barH);
    }

    if (this.currentMode === DistributionType.Uniform && bins.length > 0) {
      const total = bins.reduce((acc, val) => acc + val, 0);
      const avg = total / bins.length;
      const avgH = (avg / maxVal) * (h * 0.4);

      this.ctx.beginPath();
      this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.8)';
      this.ctx.setLineDash([5, 5]);
      this.ctx.moveTo(0, h - avgH);
      this.ctx.lineTo(w, h - avgH);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }

    this.ctx.strokeStyle = '#ecf0f1';
    this.ctx.beginPath();
    this.ctx.moveTo(0, h/2);
    this.ctx.lineTo(w, h/2);
    this.ctx.stroke();
  }

  private drawLoadBalancer(w: number, h: number) {
    this.servers.forEach(server => {
      this.ctx.fillStyle = '#2c3e50';
      this.ctx.fillRect(server.x, server.y, server.width, server.height);
      this.ctx.strokeStyle = '#95a5a6';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(server.x, server.y, server.width, server.height);

      // Diody (mrugające)
      for(let i=0; i<3; i++) {
        this.ctx.fillStyle = Math.random() > 0.5 ? '#2ecc71' : '#27ae60';
        this.ctx.beginPath();
        this.ctx.arc(server.x + 10 + i*15, server.y + 10, 3, 0, Math.PI*2);
        this.ctx.fill();
      }

      this.ctx.fillStyle = '#34495e';
      for(let i=1; i<4; i++) {
        this.ctx.fillRect(server.x + 5, server.y + i*15 + 5, server.width - 10, 2);
      }

      this.drawHealthBar(server.x, server.y - 25, server.width, 8, server.cpuLoad, 'CPU');
      this.drawHealthBar(server.x, server.y - 12, server.width, 8, server.ramLoad, 'RAM');

      server.cpuLoad = Math.max(0, server.cpuLoad - 0.5);
      server.ramLoad = Math.max(0, server.ramLoad - 0.2);
    });
  }

  private drawHealthBar(x: number, y: number, w: number, h: number, value: number, label: string) {
    this.ctx.fillStyle = '#555';
    this.ctx.fillRect(x, y, w, h);

    const color = value > 80 ? '#e74c3c' : (value > 50 ? '#f1c40f' : '#2ecc71');
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, (value / 100) * w, h);

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '8px Arial';
    this.ctx.fillText(label, x - 22, y + 7);
  }

  private handleServerHit(particleX: number) {
    const hitServer = this.servers.find(s =>
      particleX >= s.x - 20 && particleX <= s.x + s.width + 20
    );

    if (hitServer) {
      hitServer.cpuLoad = Math.min(100, hitServer.cpuLoad + 1.5);
      hitServer.ramLoad = Math.min(100, hitServer.ramLoad + 0.6);
    }
  }

  private stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }

  get uniformDistribution() {
    return DistributionType.Uniform;
  }

  get normalDistribution() {
    return DistributionType.Normal;
  }
}
