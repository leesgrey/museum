import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { useEffect, useRef } from "react";

function MuseumCanvas() {
  const SPEED = 0.02;
  const ROOM_WIDTH = 20;
  const ROOM_LENGTH = 15;
  const ROOM_HEIGHT = 5;
  const cameraDirection = useRef<THREE.Vector3>(new THREE.Vector3());
  const mountRef = useRef<HTMLDivElement | null>(null);
  const scene = useRef<THREE.Scene | null>(null);
  const camera = useRef<THREE.PerspectiveCamera | null>(null);
  const renderer = useRef<THREE.WebGLRenderer | null>(null);
  const controls = useRef<PointerLockControls | null>(null);
  const pressedKeys = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    // set up event listeners
    function handleKeyDown(e: KeyboardEvent) {
      // is it possible to use key location instead of value?
      pressedKeys.current[e.key.toLowerCase()] = true;
    }

    function handleKeyUp(e: KeyboardEvent) {
      // is it possible to use key location instead of value?
      pressedKeys.current[e.key.toLowerCase()] = false;
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    function handleMouseDown(_e: MouseEvent) {
      controls.current?.lock();
    }

    window.addEventListener("mousedown", handleMouseDown);

    // scene initialization
    scene.current = new THREE.Scene();
    camera.current = new THREE.PerspectiveCamera(
      75, // fov
      window.innerWidth / window.innerHeight, // aspect ratio
      0.1, // near clipping plane
      1000, // far clipping plane
    );
    camera.current.up.set(0, 1, 0); // set the "up" direction of the camera to be along the y-axis
    camera.current.position.z = 5;
    camera.current.position.y = 1.5;

    renderer.current = new THREE.WebGLRenderer();
    renderer.current.setSize(window.innerWidth, window.innerHeight); // can adjust resolution here by setting updateStyle = false
    mountRef.current?.appendChild(renderer.current.domElement);

    controls.current = new PointerLockControls(
      camera.current,
      renderer.current.domElement,
    );

    // create room
    const floor_geometry = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_LENGTH);
    const floor_material = new THREE.MeshStandardMaterial({ color: 0x808080 });
    const floor = new THREE.Mesh(floor_geometry, floor_material);

    const short_wall_geometry = new THREE.PlaneGeometry(
      ROOM_LENGTH,
      ROOM_HEIGHT,
    );
    const wall1 = new THREE.Mesh(short_wall_geometry, floor_material);
    wall1.rotation.y = Math.PI / 2;
    wall1.position.y = ROOM_HEIGHT / 2;
    wall1.position.x = -ROOM_WIDTH / 2;
    scene.current.add(wall1);

    // create another wall
    const wall2 = new THREE.Mesh(short_wall_geometry, floor_material);
    wall2.rotation.y = -Math.PI / 2;
    wall2.position.y = ROOM_HEIGHT / 2;
    wall2.position.x = ROOM_WIDTH / 2;
    scene.current.add(wall2);

    const long_wall_geometry = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_HEIGHT);
    const wall3 = new THREE.Mesh(long_wall_geometry, floor_material);
    wall3.position.z = -ROOM_LENGTH / 2;
    wall3.position.y = ROOM_HEIGHT / 2;
    scene.current.add(wall3);

    const wall4 = new THREE.Mesh(long_wall_geometry, floor_material);
    wall4.rotation.y = Math.PI;
    wall4.position.z = ROOM_LENGTH / 2;
    wall4.position.y = ROOM_HEIGHT / 2;
    scene.current.add(wall4);

    // rotate the floor to be horizontal
    floor.rotation.x = -Math.PI / 2;
    scene.current.add(floor);

    // ceiling
    const ceiling = new THREE.Mesh(floor_geometry, floor_material);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = ROOM_HEIGHT;
    scene.current.add(ceiling);

    // create spotlight
    const spotLight = new THREE.SpotLight(0x00ffff, 10, 30);
    spotLight.position.set(0, 2, 0);
    spotLight.target.position.set(0, 0, 0);
    scene.current.add(spotLight);
    scene.current.add(spotLight.target);

    const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    hemisphereLight.position.set(0, 20, 0);
    scene.current.add(hemisphereLight);

    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const cube = new THREE.Mesh(geometry, material); // mesh: an object that takes a geometry and applies a material to it
    cube.position.y = 0.5; // move the cube up so it's sitting on the floor
    scene.current.add(cube);

    function animate(time: number) {
      if (!renderer.current || !scene.current || !camera.current) return;

      camera.current.getWorldDirection(cameraDirection.current);
      cameraDirection.current.y = 0; // prevent flying up/down
      controls.current?.update(time); // update the controls to apply any changes to the camera's rotation

      if (pressedKeys.current["w"]) {
        camera.current.position.addScaledVector(cameraDirection.current, SPEED);
        controls.current?.lock();
      }
      if (pressedKeys.current["a"]) {
        camera.current.position.addScaledVector(
          cameraDirection.current.cross(new THREE.Vector3(0, 1, 0)),
          -SPEED,
        );
      }
      if (pressedKeys.current["s"]) {
        camera.current.position.addScaledVector(
          cameraDirection.current,
          -SPEED,
        );
      }
      if (pressedKeys.current["d"]) {
        camera.current.position.addScaledVector(
          cameraDirection.current.cross(new THREE.Vector3(0, 1, 0)),
          SPEED,
        );
      }
      camera.current.position.x = Math.max(
        camera.current.position.x,
        -ROOM_WIDTH / 2 + 0.5,
      );
      camera.current.position.x = Math.min(
        camera.current.position.x,
        ROOM_WIDTH / 2 - 0.5,
      );
      camera.current.position.z = Math.max(
        camera.current.position.z,
        -ROOM_LENGTH / 2 + 0.5,
      );
      camera.current.position.z = Math.min(
        camera.current.position.z,
        ROOM_LENGTH / 2 - 0.5,
      );

      renderer.current.render(scene.current, camera.current);
    }

    renderer.current.setAnimationLoop(animate);

    return () => {
      // cleanup
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);

      renderer.current?.setAnimationLoop(null); // stop the animation loop
      geometry.dispose();
      material.dispose();
      renderer.current?.dispose();

      if (renderer.current?.domElement.parentNode) {
        // removes renderer canvas
        renderer.current.domElement.parentNode.removeChild(
          renderer.current.domElement,
        );
      }
    };
  }, []);

  return (
    <>
      <div ref={mountRef} />
    </>
  );
}

export default MuseumCanvas;
