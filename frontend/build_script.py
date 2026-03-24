import subprocess

def run():
    with open('log.txt', 'w') as f:
        print("Running npm install...", file=f)
        f.flush()
        try:
            res = subprocess.run(['npm.cmd', 'install'], capture_output=True, text=True)
            f.write(res.stdout)
            f.write(res.stderr)
        except Exception as e:
            f.write(str(e))
            
        print("Running npm run build...", file=f)
        f.flush()
        try:
            res2 = subprocess.run(['npm.cmd', 'run', 'build'], capture_output=True, text=True)
            f.write(res2.stdout)
            f.write(res2.stderr)
        except Exception as e:
            f.write(str(e))

if __name__ == '__main__':
    run()
