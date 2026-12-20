import { Mesh, Vector3, type Camera, type Object3D } from 'three';
import type { CapeCastle, CapePieceId } from './site';

type MapPoint = [number, number, number];
type ScreenPoint = [number, number];

function footprint(root: Object3D): MapPoint[][] {
  root.updateWorldMatrix(true, true);
  const triangles: MapPoint[][] = [];
  const points = [new Vector3(), new Vector3(), new Vector3()];
  root.traverse(object => {
    if (!(object instanceof Mesh) || object.name === 'cape bedrock' || object.name === 'battered foundation') return;
    const { index, attributes } = object.geometry;
    for (let i = 0; i < (index?.count ?? attributes.position.count); i += 3) {
      points.forEach((v, j) => v.fromBufferAttribute(attributes.position, index ? index.getX(i + j) : i + j)
        .applyMatrix4(object.matrixWorld));
      const [a, b, c] = points;
      const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(area) < 1e-5) continue;
      triangles.push(points.map(v => v.toArray()));
    }
  });
  return triangles;
}

export function createSurvey(canvas: HTMLCanvasElement, castle: CapeCastle) {
  const context = canvas.getContext('2d');
  const footprints = new Map<CapePieceId, MapPoint[][]>();
  const pos = new Vector3();
  let width = 0;
  let height = 0;
  let dpr = 1;

  return function survey(camera: Camera, boxWidth: number, boxHeight: number, focus?: CapePieceId) {
    if (!context || !boxWidth || !boxHeight) return;
    const resolution = Math.min(devicePixelRatio, 2);
    if (width !== boxWidth || height !== boxHeight || dpr !== resolution) {
      width = boxWidth;
      height = boxHeight;
      dpr = resolution;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    camera.updateMatrixWorld();
    context.clearRect(0, 0, width, height);
    const project = ([x, y, z]: MapPoint): ScreenPoint => {
      pos.set(x, y, z).project(camera);
      return [(pos.x + 1) * width / 2, (1 - pos.y) * height / 2];
    };
    if (focus) {
      let triangles = footprints.get(focus);
      if (!triangles) {
        triangles = footprint(castle.pieces.find(piece => piece.id === focus)!.group);
        footprints.set(focus, triangles);
      }
      context.beginPath();
      for (const triangle of triangles) {
        const [a, b, c] = triangle.map(project);
        const signed = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        context.moveTo(...a);
        context.lineTo(...(signed > 0 ? b : c));
        context.lineTo(...(signed > 0 ? c : b));
        context.closePath();
      }
      context.fillStyle = '#ffd29376';
      context.shadowBlur = 5;
      context.shadowColor = '#f7d69f';
      context.fill();
      context.shadowBlur = 0;
    }

    function line(route: MapPoint[], dashes: number[], ink: string, width: number) {
      if (!context) return;
      context.beginPath();
      route.forEach((position, i) => {
        const point = project(position);
        if (i === 0) context.moveTo(...point);
        else context.lineTo(...point);
      });
      context.setLineDash(dashes);
      context.strokeStyle = '#242424a9';
      context.lineWidth = width + 2;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke();
      context.strokeStyle = ink;
      context.lineWidth = width;
      context.stroke();
    }
    for (const route of Object.values(castle.serviceRoutes)) line(route, [4, 5], '#f6ede0', 2.2);
    for (const stage of castle.stages) {
      line(stage.route.map(({ x, y, z }) => [x, y, z]), stage.id === 'hall' ? [5, 4] : [], '#f5b35f', 3);
    }
    const [cx, cy] = project([0, 0, 0]);
    const [nx, ny] = project([0, 0, -1]);
    const compass = Math.atan2(ny - cy, nx - cx) + Math.PI / 2;
    context.save();
    context.translate(42, height - 96);
    context.rotate(compass);
    context.setLineDash([]);
    context.fillStyle = '#f7e9d0';
    context.strokeStyle = '#2c3834';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, -14);
    context.lineTo(-5, 1);
    context.lineTo(0, -2);
    context.lineTo(5, 1);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
    context.fillStyle = '#fff4df';
    context.font = '600 13px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const offset = 23;
    context.fillText('北', 42 + Math.sin(compass) * offset, height - 96 - Math.cos(compass) * offset);

    context.setLineDash([]);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '600 11px ui-monospace, monospace';
    castle.stages.forEach((stage, i) => {
      const { x, y, z } = stage.route[0];
      const [px, py] = project([x, y, z]);
      context.beginPath();
      context.arc(px, py, 7.5, 0, Math.PI * 2);
      context.fillStyle = '#2c3834';
      context.fill();
      context.fillStyle = '#fff8e8';
      context.fillText(String(i + 1), px, py + 0.5);
    });
  };
}
