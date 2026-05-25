import os

def print_tree(path, prefix='', exclude=None):
    if exclude is None:
        exclude = {'.git', 'node_modules', '.next', '.gemini', '.agent', '.agents', '.gitattributes', '.env.local'}
    
    try:
        items = sorted([i for i in os.listdir(path) if i not in exclude])
    except PermissionError:
        return

    for i, item in enumerate(items):
        item_path = os.path.join(path, item)
        is_dir = os.path.isdir(item_path)
        is_last = (i == len(items) - 1)
        
        connector = "└── " if is_last else "├── "
        print(f"{prefix}{connector}{item}{'/' if is_dir else ''}")
        
        if is_dir:
            extension = "    " if is_last else "│   "
            print_tree(item_path, prefix + extension, exclude)

if __name__ == "__main__":
    print("aasaanop-2/")
    print_tree(".")
