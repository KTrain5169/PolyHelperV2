{
    inputs = {
        nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
        flake-utils.url = "github:numtide/flake-utils";
    };

    outputs = { self, nixpkgs, flake-utils, ... }:
        flake-utils.lib.eachDefaultSystem (system: let
            # Initialize nixpkgs
            pkgs = nixpkgs.legacyPackages.${system};
        in {
            packages = {
                default = self.packages.${system}.polyhelper;
                polyhelper = pkgs.callPackage ./nix/package.nix {
                    # Reported by the bot instead of asking git, which isn't available at runtime
                    gitCommit = self.rev or self.dirtyRev or "unknown";
                    gitDirty = !(self ? rev);
                };
            };
            devShells.default = pkgs.mkShellNoCC {
                # Add all build-time dependencies to the environment
                packages = [
                    pkgs.nodejs_24
                    pkgs.pnpm_11
                    pkgs.python3
                ];
            };
        }) // {
            hydraJobs.build = self.packages.x86_64-linux.polyhelper;
        };
}
